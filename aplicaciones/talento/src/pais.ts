// El país del negocio, el RUC de sus empresas y sus zonas horarias, como datos:
// el país sale del catálogo que se sirve (es-PE); con qué empieza el RUC de una
// empresa, de su formato; y sus zonas, de los datos de CLDR que trae el
// navegador. Nunca «si el país es Perú».
import { formatoDe, IDIOMA } from "@coddvisor/textos";

/** El código del país del catálogo que se sirve: «PE» para es-PE. */
export function paisDelCatalogo(idioma = IDIOMA): string {
  return new Intl.Locale(idioma).maximize().region ?? "";
}

/**
 * Con qué empieza el RUC de una empresa, o undefined si el país no lo dice en su formato
 * (paquetes/paises/<país>/formato.json).
 */
export const prefijoDeEmpresa = () => formatoDe(paisDelCatalogo()).prefijoDeEmpresa;

/** El código del país en un teléfono («+51»), o undefined si su formato no lo dice. */
export const prefijoTelefonico = () => formatoDe(paisDelCatalogo()).prefijoTelefonico;

/**
 * Si el RUC que se está escribiendo es de una persona: su negocio no se muestra por su nombre (RF-TAL-07). Que
 * diga lo mismo que @coddvisor/pais-pe, que no baja a la web, lo mide pais.test.ts. Es solo para la vista
 * previa: quien decide es el servidor.
 */
export function esRucDePersona(escrito: string, prefijo: string | undefined): boolean {
  const numeros = escrito.replace(/\D/g, "");
  return prefijo !== undefined && numeros.length >= prefijo.length && !numeros.startsWith(prefijo);
}

/**
 * Si los dos dicen el mismo RUC, aunque uno traiga los espacios o los guiones con que se pegó: el servidor lo
 * guarda limpio. Cuentan las letras, que otros países usan en el suyo.
 */
export function esElMismoRuc(uno: string, otro: string): boolean {
  const [a, b] = [uno, otro].map((r) => r.replace(/[^\p{L}\p{N}]/gu, "").toUpperCase());
  return a === b;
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

let zonaGuardada: string | undefined;

/**
 * La zona en que se cuentan hoy y ayer (EX-19), que es la del local. Las
 * respuestas del servidor todavía no traen la zona de su local. Mientras
 * Talento sirva un país con una sola zona (es-PE: America/Lima, de CLDR), esa
 * es la de todos sus locales. Un país con varias zonas necesita la del local
 * en cada respuesta: la prueba de las fechas de paquetes/textos lo frena.
 * Se calcula una vez por página.
 */
export function zonaDelDia(): string {
  zonaGuardada ??= zonasDelPais()[0] ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zonaGuardada;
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
