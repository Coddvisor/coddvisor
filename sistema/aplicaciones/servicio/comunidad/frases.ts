/**
 * Las frases de la comunidad, armadas con el catálogo de textos: cómo se
 * presenta quien escribió, cuándo, a cuántos les sirvió y en qué espacio va.
 *
 * Promete: cada frase sale de una clave del catálogo; lo que se arma aquí es
 * solo cuál clave y con qué números. La descripción de un negocio se arma igual
 * que en el sitio (servidor/firma.js de Coddvisor/web): «Dueña de una bodega en Arequipa,
 * 2 a 5 personas», con lo que la base dejó mostrar.
 * Asume: los códigos vienen de la base, ya achicados por comunidad.descripcion_de
 * o comunidad.caso_de; un código sin texto en el catálogo se calla, no se inventa.
 */
import type { Autor, Caso, EspacioDeLaPublicacion, Presentacion, TipoDeEspacio } from "#modulos/comunidad";
import type { ClaveDeTexto, Textos } from "./textos.ts";

/** Un texto del catálogo, con sus marcas {nombre} cambiadas por su valor. */
export function decir(textos: Textos, clave: ClaveDeTexto, valores: Readonly<Record<string, string | number>> = {}): string {
  return textos[clave].replace(/\{([a-z]+)\}/g, (marca: string, nombre: string) => {
    const valor = valores[nombre];
    return valor === undefined ? marca : String(valor);
  });
}

/** Un texto de una familia del catálogo (el nombre de un rubro, de una región…), o null si no tiene. */
export function deLaFamilia(textos: Textos, clave: string): string | null {
  return Object.prototype.hasOwnProperty.call(textos, clave) ? (textos as Readonly<Record<string, string>>)[clave] ?? null : null;
}

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const conMinuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

/** Lo que se puede decir de un negocio: cada parte puede faltar. */
export interface PartesDelNegocio {
  readonly rol: string | null;
  readonly rubro: string | null;
  readonly rubroAmplio: string | null;
  readonly region: string | null;
  readonly tamano: string | null;
}

/**
 * «Dueña de una bodega en Arequipa, 2 a 5 personas», o null si no hay nada que
 * decir. Sin nada del negocio, el rol dice que es de un negocio («Trabaja en un
 * negocio»): el sitio dice el rol suelto, pero ahí el rubro se ve casi siempre.
 */
export function describir(textos: Textos, partes: PartesDelNegocio): string | null {
  const rolAntes = partes.rol === null ? null : deLaFamilia(textos, `comunidad.rol.${partes.rol}.antes`);
  const rolSolo = partes.rol === null ? null : deLaFamilia(textos, `comunidad.rol.${partes.rol}.solo`);
  const negocio = partes.rubro !== null
    ? deLaFamilia(textos, `comunidad.rubro.${partes.rubro}.frase`)
    : partes.rubroAmplio === null ? null : deLaFamilia(textos, `comunidad.rubro-amplio.${partes.rubroAmplio}.frase`);
  const region = partes.region === null ? null : deLaFamilia(textos, `comunidad.region.${partes.region}`);
  const tamano = partes.tamano === null ? null : deLaFamilia(textos, `comunidad.tamano.${partes.tamano}.frase`);

  let detalle: string | null = null;
  if (rolAntes !== null && negocio !== null) detalle = decir(textos, "comunidad.firma.rol-y-negocio", { rol: rolAntes, negocio });
  else if (negocio !== null) detalle = conMayuscula(negocio);
  else if (rolSolo !== null) detalle = rolSolo;
  if (region !== null) {
    detalle = detalle === null ? decir(textos, "comunidad.firma.solo-region", { region }) : decir(textos, "comunidad.firma.con-region", { detalle, region });
  }
  if (tamano !== null && detalle !== null) detalle = decir(textos, "comunidad.firma.con-tamano", { detalle, tamano });
  return detalle;
}

/** Cómo firma algo: un nombre en negrita y, si hay, lo que se dice de su negocio. Nunca los dos vacíos. */
export interface FirmaVisible {
  /** null solo en lo que vino de una guía sin nombre: como en el sitio, firma su negocio. */
  readonly nombre: string | null;
  readonly detalle: string | null;
}

/** La firma de una publicación o de una respuesta, con lo que la base dejó mostrar. */
export function firmaDe(textos: Textos, autor: Autor, presentacion: Presentacion | undefined, caso: Caso | undefined): FirmaVisible {
  switch (autor.autoria) {
    case "perfil": {
      if (presentacion === undefined || !presentacion.enLaComunidad || presentacion.nombre === null) {
        return { nombre: decir(textos, "comunidad.firma.dejo"), detalle: null };
      }
      return { nombre: presentacion.nombre, detalle: describir(textos, presentacion) };
    }
    case "sin_firma":
      return { nombre: decir(textos, "comunidad.firma.sin-firma"), detalle: caso === undefined ? null : describir(textos, { rol: null, ...caso }) };
    case "quien_pregunto":
      return { nombre: decir(textos, "comunidad.firma.quien-pregunto"), detalle: null };
    case "equipo":
      return { nombre: decir(textos, "comunidad.firma.equipo"), detalle: null };
    case "guia": {
      // Como la página de la guía (servidor/firma.js de Coddvisor/web, firmaTexto): sin nombre,
      // firma su negocio; sin nombre ni negocio, «Alguien de la comunidad».
      const f = autor.firmaDeGuia;
      const detalle = f === null ? null : describir(textos, { rol: f.rol, rubro: f.rubro, rubroAmplio: null, region: f.region, tamano: f.tamano });
      const nombre = f?.nombre ?? null;
      return { nombre: nombre ?? (detalle === null ? decir(textos, "comunidad.firma.sin-firma") : null), detalle };
    }
  }
}

/**
 * Con qué se cuentan hoy y ayer (EX-19): el idioma, la zona horaria del país de
 * la comunidad (nucleo.pais.zona_horaria) y la hora de ahora, que llega como
 * dato. Nunca la zona del servidor ni la del aparato de quien lee.
 */
export interface Reloj {
  readonly idioma: string;
  readonly zona: string;
  readonly ahoraMs: number;
}

const FECHA = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;

/** El día en que cae un instante en una zona horaria, como AAAA-MM-DD. */
export function diaEn(idioma: string, zona: string, ms: number): string {
  const partes = new Intl.DateTimeFormat(idioma, { numberingSystem: "latn", timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ms);
  const parte = (tipo: Intl.DateTimeFormatPartTypes): string => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

/** El instante de las 00:00 UTC de un día AAAA-MM-DD, o null si no tiene esa forma o no existe (un 30 de febrero). */
function inicioEnUtc(dia: string): number | null {
  const partes = FECHA.exec(dia);
  if (partes === null) return null;
  const [, ano = "", mes = "", diaDelMes = ""] = partes;
  const ms = Date.UTC(Number(ano), Number(mes) - 1, Number(diaDelMes));
  return new Date(ms).toISOString().slice(0, dia.length) === dia ? ms : null;
}

/** Si un día AAAA-MM-DD es hoy, ayer u otro, frente al día de hoy, los dos del mismo país. */
function cualDia(dia: string, hoy: string): "hoy" | "ayer" | "otro" {
  if (dia === hoy) return "hoy";
  const inicioDeHoy = inicioEnUtc(hoy);
  if (inicioDeHoy === null) return "otro";
  const ayer = new Date(inicioDeHoy);
  ayer.setUTCDate(ayer.getUTCDate() - 1);
  return ayer.toISOString().slice(0, hoy.length) === dia ? "ayer" : "otro";
}

/**
 * «25/11/2026», desde AAAA-MM-DD: el día, el mes y el año, como los escribe el
 * formateador del idioma (EX-19). En UTC, porque es un día y no una hora: así
 * no se corre. Una fecha sin esa forma no se muestra.
 */
export function fecha(idioma: string, dia: string): string | null {
  const ms = inicioEnUtc(dia);
  return ms === null ? null : new Intl.DateTimeFormat(idioma, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(ms);
}

/** Las claves de una frase con fecha: una para hoy, otra para ayer y otra para los demás días, con {fecha} (EX-19). */
export interface ClavesDelDia {
  readonly hoy: ClaveDeTexto;
  readonly ayer: ClaveDeTexto;
  readonly otro: ClaveDeTexto;
}

/**
 * La clave que va para un día AAAA-MM-DD y su fecha escrita, para la frase que
 * va junto a un registro: «Verificada hoy», «Verificada ayer» o «Verificada el
 * 21/11/2026». Nunca se pega un pedazo. Null si el día no tiene forma.
 */
export function delDia(reloj: Reloj, dia: string, claves: ClavesDelDia): { readonly clave: ClaveDeTexto; readonly fecha: string } | null {
  const escrita = fecha(reloj.idioma, dia);
  if (escrita === null) return null;
  return { clave: claves[cualDia(dia, diaEn(reloj.idioma, reloj.zona, reloj.ahoraMs))], fecha: escrita };
}

/**
 * Cuándo se publicó algo, junto a lo publicado (EX-19): «Hoy», «Ayer» o
 * «25/11/2026», contado con el día del país. Lo que llega del futuro (un reloj
 * adelantado) dice su día.
 */
export function cuando(textos: Textos, reloj: Reloj, publicadoMs: number): string {
  const dia = diaEn(reloj.idioma, reloj.zona, publicadoMs);
  switch (cualDia(dia, diaEn(reloj.idioma, reloj.zona, reloj.ahoraMs))) {
    case "hoy": return decir(textos, "comunidad.dia.hoy");
    case "ayer": return decir(textos, "comunidad.dia.ayer");
    case "otro": return fecha(reloj.idioma, dia) ?? "";
  }
}

/** «A 14 dueños les sirvió», o null si todavía no le sirvió a nadie. */
export function sirvio(textos: Textos, personas: number): string | null {
  if (personas <= 0) return null;
  return personas === 1 ? decir(textos, "comunidad.hilo.sirvio.uno") : decir(textos, "comunidad.hilo.sirvio.varios", { n: personas });
}

/** «2 respuestas», «1 respuesta» o «Sin respuestas». */
export function respuestas(textos: Textos, n: number): string {
  if (n <= 0) return decir(textos, "comunidad.hilo.respuestas.cero");
  return n === 1 ? decir(textos, "comunidad.hilo.respuestas.uno") : decir(textos, "comunidad.hilo.respuestas.varios", { n });
}

/** El nombre de un espacio, según su tipo: el de un tema, de un rubro o de una región. */
export function nombreDelEspacio(textos: Textos, codigo: string, tipo: TipoDeEspacio): string | null {
  if (tipo === "rubro") return deLaFamilia(textos, `comunidad.rubro.${codigo}`);
  if (tipo === "region") return deLaFamilia(textos, `comunidad.region.${codigo}`);
  return deLaFamilia(textos, `comunidad.espacio.${codigo}`);
}

/** «Marketing y clientes, y ropa o calzado»: el espacio de una publicación y, si también va en otro, ese otro. */
export function dondeVa(textos: Textos, espacio: EspacioDeLaPublicacion, segundo: EspacioDeLaPublicacion | null): string | null {
  const primero = nombreDelEspacio(textos, espacio.codigo, espacio.tipo);
  if (primero === null) return null;
  const otro = segundo === null ? null : nombreDelEspacio(textos, segundo.codigo, segundo.tipo);
  return otro === null ? primero : decir(textos, "comunidad.hilo.dos-espacios", { primero, segundo: conMinuscula(otro) });
}
