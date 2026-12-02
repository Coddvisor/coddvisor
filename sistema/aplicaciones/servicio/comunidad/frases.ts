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

const MINUTO_MS = 60_000;
const HORA_MS = 60 * MINUTO_MS;
const DIA_MS = 24 * HORA_MS;
const DIAS_DEL_MES = 30;
const DIAS_DEL_ANO = 365;

/** «Hace 3 horas». La hora es la de ahora, que llega como dato; lo que viene del futuro dice «hace un momento». */
export function cuando(textos: Textos, ahoraMs: number, publicadoMs: number): string {
  const pasado = Math.max(0, ahoraMs - publicadoMs);
  const contar = (n: number, uno: ClaveDeTexto, varios: ClaveDeTexto): string => (n === 1 ? decir(textos, uno) : decir(textos, varios, { n }));
  if (pasado < MINUTO_MS) return decir(textos, "comunidad.tiempo.ahora");
  if (pasado < HORA_MS) return contar(Math.floor(pasado / MINUTO_MS), "comunidad.tiempo.minutos.uno", "comunidad.tiempo.minutos.varios");
  if (pasado < DIA_MS) return contar(Math.floor(pasado / HORA_MS), "comunidad.tiempo.horas.uno", "comunidad.tiempo.horas.varios");
  const dias = Math.floor(pasado / DIA_MS);
  if (dias < DIAS_DEL_MES) return contar(dias, "comunidad.tiempo.dias.uno", "comunidad.tiempo.dias.varios");
  if (dias < DIAS_DEL_ANO) return contar(Math.floor(dias / DIAS_DEL_MES), "comunidad.tiempo.meses.uno", "comunidad.tiempo.meses.varios");
  return contar(Math.floor(dias / DIAS_DEL_ANO), "comunidad.tiempo.anos.uno", "comunidad.tiempo.anos.varios");
}

const FECHA = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;

/** «25 de noviembre de 2026», desde AAAA-MM-DD. Una fecha sin esa forma no se muestra. */
export function fecha(textos: Textos, dia: string): string | null {
  const partes = FECHA.exec(dia);
  if (partes === null) return null;
  const [, ano = "", mes = "", diaDelMes = ""] = partes;
  const nombreDelMes = deLaFamilia(textos, `comunidad.mes.${String(Number(mes))}`);
  return nombreDelMes === null ? null : decir(textos, "comunidad.fecha", { dia: Number(diaDelMes), mes: nombreDelMes, ano });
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
