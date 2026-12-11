/**
 * Lo que la comunidad lee para mostrar sus páginas (comunidad-etapa-2.md,
 * secciones 2, 8 y 9). Corre con el rol de la aplicación, dentro de la
 * transacción del pedido, y solo lee.
 *
 * Promete:
 *   - las listas de hilos de un país, en todo el país o en un espacio, por
 *     vista y por cursor, con tope; solo lo que está en circulación; cada hilo,
 *     con el comienzo de la respuesta que se ve primero al abrirlo y de dónde
 *     salió (una consulta más por página, no una por hilo);
 *   - un hilo entero: su publicación y sus respuestas, con tope;
 *   - la búsqueda en español del país, sobre las publicaciones en circulación;
 *   - los espacios del país, y si está abierto para leer.
 * Cómo se presenta cada perfil no se lee aquí: lo dice la puerta firmada
 * comunidad.descripcion_de (datos/puertas.ts), que aplica el mínimo de perfiles.
 * La aplicación no puede leer lo reservado de un perfil (decisión g).
 * Asume: el país y el espacio vienen ya revisados como códigos; el cursor, ya
 * leído por dominio/vistas.ts. Cada consulta es un texto literal (SV-01): una
 * por vista y alcance, para que cada una use su índice.
 */
import type { Fila, Transaccion } from "#nucleo";
import type { Cursor, Vista } from "../dominio/vistas.ts";
import { TOPE_DEL_INSTANTE_US } from "../dominio/vistas.ts";
import { LIMITES_DE_LA_COMUNIDAD } from "../limites.ts";
import { booleano, entero, enteroONulo, texto, textoONulo, unoDe } from "./filas.ts";

export type Autoria = "perfil" | "sin_firma" | "quien_pregunto" | "equipo" | "guia";
export type Origen = "comunidad" | "guia" | "contenido_inicial";
export type TipoDePublicacion = "pregunta" | "corto";
export type TipoDeEspacio = "tema" | "rubro" | "region" | "oportunidades";

const AUTORIAS: readonly Autoria[] = ["perfil", "sin_firma", "quien_pregunto", "equipo", "guia"];
const ORIGENES: readonly Origen[] = ["comunidad", "guia", "contenido_inicial"];
const TIPOS: readonly TipoDePublicacion[] = ["pregunta", "corto"];
const TIPOS_DE_ESPACIO: readonly TipoDeEspacio[] = ["tema", "rubro", "region", "oportunidades"];

/** La firma de una pregunta llegada de una guía, tal como la muestra la página del sitio. */
export interface FirmaDeGuia {
  readonly nombre: string | null;
  readonly rol: string | null;
  readonly rubro: string | null;
  readonly region: string | null;
  /** Solo si el tamaño es de los que se muestran (comunidad.tamano.es_visible). */
  readonly tamano: string | null;
}

/** Quién escribió algo, como lo dice la base. Cómo se ve lo decide la página. */
export interface Autor {
  readonly autoria: Autoria;
  /** El perfil que firmó, si firmó con perfil. Nunca sale en una dirección. */
  readonly perfil: string | null;
  readonly firmaDeGuia: FirmaDeGuia | null;
}

/** Un espacio donde va una publicación, con su tipo: así se sabe con qué nombre mostrarlo. */
export interface EspacioDeLaPublicacion {
  readonly codigo: string;
  readonly tipo: TipoDeEspacio;
}

export interface HiloEnLista {
  readonly raiz: string;
  readonly tipo: TipoDePublicacion;
  /** El espacio de la publicación (un tema, casi siempre), y el de su rubro si también va ahí. */
  readonly espacio: EspacioDeLaPublicacion;
  readonly segundoEspacio: EspacioDeLaPublicacion | null;
  readonly texto: string;
  readonly autor: Autor;
  readonly origen: Origen;
  readonly respuestas: number;
  readonly personas: number;
  readonly publicadoMs: number;
  /** Si quien preguntó ya eligió una respuesta, y si esa respuesta es del equipo. */
  readonly tieneElegida: boolean;
  readonly elegidaEsDelEquipo: boolean;
  /** La respuesta que se ve primero al abrir el hilo, o null si no tiene ninguna en circulación. */
  readonly primeraRespuesta: PrimeraRespuesta | null;
  /** Dónde sigue la lista después de este hilo, en la vista en que se pidió. */
  readonly siguiente: Cursor;
}

/**
 * Lo que la lista muestra de la respuesta que se ve primero al abrir un hilo:
 * la elegida, o la que sirvió a más personas y, entre iguales, la más vieja
 * (el mismo orden que leerHilo). Solo una que cuenta como respuesta
 * (comunidad.cuenta_como_respuesta): lo que agrega quien preguntó no, así la
 * tarjeta nunca dice «Sin respuestas» con una debajo. Sin su firma: quien
 * responde se presenta en el hilo, con todo lo que la base deja decir de su negocio.
 */
export interface PrimeraRespuesta {
  /**
   * El comienzo de su texto, con los espacios seguidos juntados en uno: hasta
   * LIMITES_DE_LA_COMUNIDAD.largoDeLaPrimeraRespuesta caracteres y uno más, para
   * que la página sepa si sigue y la corte en una palabra.
   */
  readonly texto: string;
  readonly autoria: Autoria;
  /** De dónde salió, como la de un hilo: con sus guías («Sale de») si es de ejemplo. */
  readonly procedencia: Procedencia;
}

export interface PaginaDeHilos {
  readonly hilos: readonly HiloEnLista[];
  /** El cursor de la página siguiente, o null si no hay más. */
  readonly siguiente: Cursor | null;
}

/** Dónde se lista: en todo el país, o en uno de sus espacios. */
export type Alcance = { readonly pais: string; readonly espacio: string | null };

// El cursor de la primera página: más alto que cualquier valor real, así cada
// vista usa siempre la misma comparación y su mismo índice. El id no importa:
// ningún hilo tiene ese puntaje ni ese instante.
const PRIMER_PUNTAJE = "9223372036854775807";
// El 1 de enero del año 10000, en microsegundos: después de todo lo publicado.
const PRIMER_INSTANTE_US = TOPE_DEL_INSTANTE_US;
const PRIMER_ID = "ffffffff-ffff-ffff-ffff-ffffffffffff"; // valor-fijo-permitido: el id más alto, solo para pedir la primera página.

function firmaDeGuia(f: Fila): FirmaDeGuia | null {
  if (texto(f, "autoria_codigo") !== "guia") return null;
  return {
    nombre: textoONulo(f, "firma_de_guia_nombre"),
    rol: textoONulo(f, "firma_de_guia_rol_codigo"),
    rubro: textoONulo(f, "firma_de_guia_rubro_codigo"),
    region: textoONulo(f, "firma_de_guia_region_codigo"),
    tamano: textoONulo(f, "firma_de_guia_tamano_codigo"),
  };
}

const autorDe = (f: Fila): Autor => ({ autoria: unoDe(f, "autoria_codigo", AUTORIAS), perfil: textoONulo(f, "perfil_id"), firmaDeGuia: firmaDeGuia(f) });

const espacioDe = (f: Fila): EspacioDeLaPublicacion => ({ codigo: texto(f, "espacio_codigo"), tipo: unoDe(f, "espacio_tipo_codigo", TIPOS_DE_ESPACIO) });

function segundoEspacioDe(f: Fila): EspacioDeLaPublicacion | null {
  const codigo = textoONulo(f, "segundo_espacio_codigo");
  return codigo === null ? null : { codigo, tipo: unoDe(f, "segundo_espacio_tipo_codigo", TIPOS_DE_ESPACIO) };
}

function hiloDe(f: Fila): Omit<HiloEnLista, "primeraRespuesta"> {
  const raiz = texto(f, "raiz_id");
  return {
    raiz,
    tipo: unoDe(f, "tipo_codigo", TIPOS),
    espacio: espacioDe(f),
    segundoEspacio: segundoEspacioDe(f),
    texto: texto(f, "texto"),
    autor: autorDe(f),
    origen: unoDe(f, "origen_codigo", ORIGENES),
    respuestas: entero(f, "respuestas"),
    personas: entero(f, "personas"),
    publicadoMs: entero(f, "publicado_ms"),
    tieneElegida: booleano(f, "tiene_elegida"),
    elegidaEsDelEquipo: booleano(f, "elegida_del_equipo"),
    siguiente: { clave: texto(f, "clave"), raiz },
  };
}

/** Una página de una vista, en todo el país o en un espacio. Trae uno de más para saber si hay otra página. */
export async function listarHilos(t: Transaccion, alcance: Alcance, vista: Vista, cursor: Cursor | null): Promise<PaginaDeHilos> {
  const tope = LIMITES_DE_LA_COMUNIDAD.hilosPorPagina;
  const raiz = cursor?.raiz ?? PRIMER_ID;
  const desde = cursor?.clave ?? (vista === "sirvio" ? PRIMER_PUNTAJE : PRIMER_INSTANTE_US);
  const pedir = tope + 1;
  let filas: readonly Fila[];
  if (alcance.espacio === null) {
    if (vista === "sirvio") filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, h.puntaje::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.esta_en_circulacion and h.es_principal
    and (h.puntaje, h.raiz_id) < ($2::int8, $3::uuid)
  order by h.puntaje desc, h.raiz_id desc
  limit $4`, [alcance.pais, desde, raiz, pedir]);
    else if (vista === "nuevo") filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, (extract(epoch from h.publicado_en) * 1000000)::int8::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.esta_en_circulacion and h.es_principal
    and (h.publicado_en, h.raiz_id) < (timestamptz 'epoch' + $2::int8 * interval '1 microsecond', $3::uuid)
  order by h.publicado_en desc, h.raiz_id desc
  limit $4`, [alcance.pais, desde, raiz, pedir]);
    else filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, (extract(epoch from h.publicado_en) * 1000000)::int8::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.esta_en_circulacion and h.es_principal and h.esta_sin_responder
    and (h.publicado_en, h.raiz_id) < (timestamptz 'epoch' + $2::int8 * interval '1 microsecond', $3::uuid)
  order by h.publicado_en desc, h.raiz_id desc
  limit $4`, [alcance.pais, desde, raiz, pedir]);
  } else if (vista === "sirvio") {
    filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, h.puntaje::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.espacio_codigo = $2 and h.esta_en_circulacion
    and (h.puntaje, h.raiz_id) < ($3::int8, $4::uuid)
  order by h.puntaje desc, h.raiz_id desc
  limit $5`, [alcance.pais, alcance.espacio, desde, raiz, pedir]);
  } else if (vista === "nuevo") {
    filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, (extract(epoch from h.publicado_en) * 1000000)::int8::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.espacio_codigo = $2 and h.esta_en_circulacion
    and (h.publicado_en, h.raiz_id) < (timestamptz 'epoch' + $3::int8 * interval '1 microsecond', $4::uuid)
  order by h.publicado_en desc, h.raiz_id desc
  limit $5`, [alcance.pais, alcance.espacio, desde, raiz, pedir]);
  } else {
    filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, (extract(epoch from h.publicado_en) * 1000000)::int8::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from comunidad.hilo h
  join comunidad.aporte a on a.id = h.raiz_id
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where h.pais_codigo = $1 and h.espacio_codigo = $2 and h.esta_en_circulacion and h.esta_sin_responder
    and (h.publicado_en, h.raiz_id) < (timestamptz 'epoch' + $3::int8 * interval '1 microsecond', $4::uuid)
  order by h.publicado_en desc, h.raiz_id desc
  limit $5`, [alcance.pais, alcance.espacio, desde, raiz, pedir]);
  }
  const hilos = await conSuPrimeraRespuesta(t, filas.slice(0, tope).map(hiloDe));
  const ultimo = hilos.at(-1);
  return { hilos, siguiente: filas.length > tope && ultimo !== undefined ? ultimo.siguiente : null };
}

/**
 * La respuesta que se ve primero de cada hilo de una página, en una sola
 * consulta (y una más para las guías de las de ejemplo). Cada hilo busca sus
 * respuestas por el índice aporte_del_hilo y ordena las de su primer nivel
 * para quedarse con una: el costo crece con las respuestas de los hilos de la
 * página (hoy, unas pocas por hilo; con miles, convendrá guardar la destacada
 * en comunidad.hilo). Devuelve como mucho hilosPorPagina filas. Lo retirado ya
 * no tiene texto y no se muestra.
 */
async function conSuPrimeraRespuesta(t: Transaccion, hilos: readonly Omit<HiloEnLista, "primeraRespuesta">[]): Promise<HiloEnLista[]> {
  if (hilos.length === 0) return [];
  const filas = await t.consultar(`
  select x.raiz_id::text as raiz_id, r.id::text as id, left(btrim(regexp_replace(r.texto, '[[:space:]]+', ' ', 'g')), $2::int + 1) as texto,
         r.autoria_codigo, r.origen_codigo, g.titulo as guia_titulo, g.ruta as guia_ruta, r.fecha_guia_verificada::text as fecha_guia_verificada
  from unnest($1::uuid[]) as x (raiz_id)
  join comunidad.aporte p on p.id = x.raiz_id
  cross join lateral (
    select a.id, a.texto, a.autoria_codigo, a.origen_codigo, a.pais_codigo, a.guia_codigo, a.fecha_guia_verificada
    from comunidad.aporte a
    left join comunidad.conteo_de_aporte c on c.id = a.id
    left join comunidad.respuesta_elegida e on e.id = x.raiz_id
    where a.raiz_id = x.raiz_id and a.nivel = 1 and a.texto is not null
      -- Lo mismo que comunidad.cuenta_como_respuesta, que la aplicación no puede llamar: lo de quien preguntó no cuenta.
      and a.autoria_codigo <> 'quien_pregunto'
      and not (p.autoria_codigo = 'perfil' and a.autoria_codigo = 'perfil' and a.perfil_id = p.perfil_id)
    order by coalesce(a.id = e.respuesta_id, false) desc, coalesce(c.personas, 0) desc, a.publicado_en, a.id
    limit 1
  ) r
  left join comunidad.guia g on g.pais_codigo = r.pais_codigo and g.codigo = r.guia_codigo`,
  [hilos.map((h) => h.raiz), LIMITES_DE_LA_COMUNIDAD.largoDeLaPrimeraRespuesta]);
  const deEjemplo = filas.filter((f) => texto(f, "origen_codigo") === "contenido_inicial").map((f) => texto(f, "id"));
  const fuentes = await fuentesDe(t, deEjemplo);
  const porHilo = new Map(filas.map((f): [string, PrimeraRespuesta] => [texto(f, "raiz_id"), {
    texto: texto(f, "texto"),
    autoria: unoDe(f, "autoria_codigo", AUTORIAS),
    procedencia: { ...procedenciaDe(f), fuentes: fuentes.get(texto(f, "id")) ?? [] },
  }]));
  return hilos.map((h) => ({ ...h, primeraRespuesta: porHilo.get(h.raiz) ?? null }));
}

// ---------------------------------------------------------------------------
// Un hilo
// ---------------------------------------------------------------------------

/** Una guía de donde sale una respuesta del equipo (comunidad.fuente), en su orden. */
export interface FuenteLeida {
  readonly titulo: string;
  readonly ruta: string;
  /** El día en que se verificó la versión de la guía que se usó, como AAAA-MM-DD, o null si la guía no se verifica. */
  readonly verificadaEl: string | null;
  /**
   * Si la guía se verificó después (también por primera vez, si se citó sin
   * fecha): entonces la respuesta quedó para revisar y la guía tiene la versión
   * al día (comunidad-contenido-inicial.md, «Atada a su guía»).
   */
  readonly hayVersionNueva: boolean;
  /** Si el sitio ya no publica la guía: se nombra sin enlace, y nunca como «al día». */
  readonly archivada: boolean;
}

/** Lo que trae una publicación o una respuesta de una guía o del equipo: de dónde vino. */
export interface Procedencia {
  readonly origen: Origen;
  readonly guia: { readonly titulo: string; readonly ruta: string } | null;
  /** El día en que el equipo la verificó contra la norma, como AAAA-MM-DD, o null. */
  readonly verificadaEl: string | null;
  /** De una respuesta de ejemplo: las guías de su última edición, en orden («Sale de»). Vacío en lo demás. */
  readonly fuentes: readonly FuenteLeida[];
}

export interface PublicacionDelHilo {
  readonly id: string;
  readonly tipo: TipoDePublicacion;
  readonly espacio: EspacioDeLaPublicacion;
  readonly segundoEspacio: EspacioDeLaPublicacion | null;
  /** Vacío si salió de circulación: su texto ya no está en lo que lee la aplicación. */
  readonly texto: string | null;
  readonly autor: Autor;
  readonly procedencia: Procedencia;
  readonly tambienEnLaGuia: number | null;
  readonly publicadoMs: number;
  readonly enCirculacion: boolean;
  readonly respuestas: number;
  readonly personas: number;
  readonly elegida: string | null;
}

export interface RespuestaLeida {
  readonly id: string;
  readonly nivel: 1 | 2;
  readonly padre: string;
  readonly texto: string | null;
  readonly autor: Autor;
  readonly procedencia: Procedencia;
  readonly personas: number;
  readonly publicadoMs: number;
  readonly enCirculacion: boolean;
}

export interface HiloLeido {
  readonly publicacion: PublicacionDelHilo;
  readonly respuestas: readonly RespuestaLeida[];
  /** Si el hilo tiene más respuestas que las que se leyeron (los topes). */
  readonly hayMas: boolean;
}

function procedenciaDe(f: Fila): Procedencia {
  const titulo = textoONulo(f, "guia_titulo");
  const ruta = textoONulo(f, "guia_ruta");
  return {
    origen: unoDe(f, "origen_codigo", ORIGENES),
    guia: titulo === null || ruta === null ? null : { titulo, ruta },
    verificadaEl: textoONulo(f, "fecha_guia_verificada"),
    fuentes: [],
  };
}

/**
 * Las guías de cada respuesta de ejemplo pedida, de su última edición y en su
 * orden, con la fecha de la versión que se usó y si la guía se verificó después.
 * Una sola consulta para todo el hilo.
 */
async function fuentesDe(t: Transaccion, respuestas: readonly string[]): Promise<ReadonlyMap<string, readonly FuenteLeida[]>> {
  const porRespuesta = new Map<string, FuenteLeida[]>();
  if (respuestas.length === 0) return porRespuesta;
  const filas = await t.consultar(`
  select f.aporte_id::text as aporte_id, g.titulo, g.ruta, f.fecha_guia_verificada::text as fecha, g.archivado_en is not null as archivada,
         exists (select 1 from comunidad.guia_verificada v
                 where v.pais_codigo = f.pais_codigo and v.guia_codigo = f.guia_codigo
                   and (f.fecha_guia_verificada is null or v.fecha_verificada > f.fecha_guia_verificada)) as hay_version_nueva
  from comunidad.fuente f
  join comunidad.aporte a on a.id = f.aporte_id and a.numero_de_edicion = f.numero_de_edicion
  join comunidad.guia g on g.pais_codigo = f.pais_codigo and g.codigo = f.guia_codigo
  where f.aporte_id = any ($1::uuid[])
  order by f.aporte_id, f.orden`, [respuestas]);
  for (const f of filas) {
    const id = texto(f, "aporte_id");
    const lista = porRespuesta.get(id) ?? [];
    lista.push({
      titulo: texto(f, "titulo"), ruta: texto(f, "ruta"), verificadaEl: textoONulo(f, "fecha"),
      hayVersionNueva: booleano(f, "hay_version_nueva"), archivada: booleano(f, "archivada"),
    });
    porRespuesta.set(id, lista);
  }
  return porRespuesta;
}

function nivelDe(f: Fila): 1 | 2 {
  const n = entero(f, "nivel");
  if (n !== 1 && n !== 2) throw new TypeError("Una respuesta es del nivel 1 o 2.");
  return n;
}

function respuestaDe(f: Fila): RespuestaLeida {
  const nivel = nivelDe(f);
  return {
    id: texto(f, "id"),
    nivel,
    padre: texto(f, "padre_id"),
    texto: textoONulo(f, "texto"),
    autor: autorDe(f),
    procedencia: procedenciaDe(f),
    personas: entero(f, "personas"),
    publicadoMs: entero(f, "publicado_ms"),
    enCirculacion: booleano(f, "en_circulacion"),
  };
}

/** Un hilo del país, o null si no existe en ese país. Lo que salió de circulación vuelve sin su texto. */
export async function leerHilo(t: Transaccion, pais: string, id: string): Promise<HiloLeido | null> {
  const [f] = await t.consultar(`
  select a.id::text as id, a.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto, a.autoria_codigo,
         a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
         a.firma_de_guia_region_codigo, case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.tambien_en_la_guia, a.origen_codigo, g.titulo as guia_titulo, g.ruta as guia_ruta,
         a.fecha_guia_verificada::text as fecha_guia_verificada,
         (extract(epoch from a.publicado_en) * 1000)::int8::text as publicado_ms,
         h.esta_en_circulacion, h.respuestas, coalesce(c.personas, 0) as personas, e.respuesta_id::text as elegida
  from comunidad.aporte a
  join comunidad.hilo h on h.raiz_id = a.id and h.es_principal
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.guia g on g.pais_codigo = a.pais_codigo and g.codigo = a.guia_codigo
  left join comunidad.conteo_de_aporte c on c.id = a.id
  left join comunidad.respuesta_elegida e on e.id = a.id
  where a.id = $1 and a.pais_codigo = $2 and a.nivel = 0`, [id, pais]);
  if (f === undefined) return null;
  const publicacion: PublicacionDelHilo = {
    id: texto(f, "id"),
    tipo: unoDe(f, "tipo_codigo", TIPOS),
    espacio: espacioDe(f),
    segundoEspacio: segundoEspacioDe(f),
    texto: textoONulo(f, "texto"),
    autor: autorDe(f),
    procedencia: procedenciaDe(f),
    tambienEnLaGuia: enteroONulo(f, "tambien_en_la_guia"),
    publicadoMs: entero(f, "publicado_ms"),
    enCirculacion: booleano(f, "esta_en_circulacion"),
    respuestas: entero(f, "respuestas"),
    personas: entero(f, "personas"),
    elegida: textoONulo(f, "elegida"),
  };
  // Las del primer nivel: la elegida primero, después las que sirvieron a más
  // personas. Lo que está en circulación es lo que tiene su texto: la base lo
  // vacía en la misma transacción en que lo saca (aporte_texto_en_circulacion).
  // Aunque la publicación ya no esté, las respuestas de los demás siguen.
  const tope = LIMITES_DE_LA_COMUNIDAD.respuestasDelPrimerNivel;
  const primeras = await t.consultar(`
  select a.id::text as id, a.nivel, a.padre_id::text as padre_id, a.texto, a.autoria_codigo,
         a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
         a.firma_de_guia_region_codigo, case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, g.titulo as guia_titulo, g.ruta as guia_ruta, a.fecha_guia_verificada::text as fecha_guia_verificada,
         (extract(epoch from a.publicado_en) * 1000)::int8::text as publicado_ms,
         a.texto is not null as en_circulacion, coalesce(c.personas, 0) as personas
  from comunidad.aporte a
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.guia g on g.pais_codigo = a.pais_codigo and g.codigo = a.guia_codigo
  left join comunidad.conteo_de_aporte c on c.id = a.id
  where a.raiz_id = $1 and a.nivel = 1
  order by coalesce(a.id = $2::uuid, false) desc, coalesce(c.personas, 0) desc, a.publicado_en, a.id
  limit $3`, [id, publicacion.elegida, tope + 1]);
  const delPrimerNivel = primeras.slice(0, tope).map(respuestaDe);
  if (delPrimerNivel.length === 0) return { publicacion, respuestas: [], hayMas: false };
  // Debajo de cada una, las suyas por orden de llegada, hasta su tope.
  const porRespuesta = LIMITES_DE_LA_COMUNIDAD.respuestasPorRespuesta;
  const segundas = await t.consultar(`
  select x.* from (
    select a.id::text as id, a.nivel, a.padre_id::text as padre_id, a.texto, a.autoria_codigo,
           a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
           a.firma_de_guia_region_codigo, case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
           a.origen_codigo, g.titulo as guia_titulo, g.ruta as guia_ruta, a.fecha_guia_verificada::text as fecha_guia_verificada,
           (extract(epoch from a.publicado_en) * 1000)::int8::text as publicado_ms,
           a.texto is not null as en_circulacion, coalesce(c.personas, 0) as personas,
           row_number() over (partition by a.padre_id order by a.publicado_en, a.id) as orden
    from comunidad.aporte a
    left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
    left join comunidad.guia g on g.pais_codigo = a.pais_codigo and g.codigo = a.guia_codigo
    left join comunidad.conteo_de_aporte c on c.id = a.id
    where a.raiz_id = $1 and a.nivel = 2 and a.padre_id = any ($2::uuid[])
  ) x
  where x.orden <= $3
  order by x.padre_id, x.orden`, [id, delPrimerNivel.map((r) => r.id), porRespuesta + 1]);
  const segundasEnTope = segundas.filter((f) => entero(f, "orden") <= porRespuesta).map(respuestaDe);
  // «Sale de»: solo las respuestas de ejemplo que siguen a la vista tienen fuentes que mostrar.
  const todas = [...delPrimerNivel, ...segundasEnTope];
  const fuentes = await fuentesDe(t, todas.filter((r) => r.procedencia.origen === "contenido_inicial" && r.enCirculacion).map((r) => r.id));
  return {
    publicacion,
    respuestas: todas.map((r) => {
      const deLaRespuesta = fuentes.get(r.id);
      return deLaRespuesta === undefined ? r : { ...r, procedencia: { ...r.procedencia, fuentes: deLaRespuesta } };
    }),
    hayMas: primeras.length > tope || segundas.length > segundasEnTope.length,
  };
}

// ---------------------------------------------------------------------------
// Buscar
// ---------------------------------------------------------------------------

// La búsqueda del país (comunidad.busqueda_por_pais), sin tildes, sobre lo que
// está en circulación. Lo retirado ya no tiene búsqueda: la base la vacía con
// su texto.

/** Lo que encontró una búsqueda: hasta una página, y si había más. */
export interface Encontradas {
  readonly hilos: readonly HiloEnLista[];
  readonly hayMas: boolean;
}

/** Las publicaciones del país que encuentra un texto, las que más coinciden primero. Hasta una página, y si hay más. */
export async function buscar(t: Transaccion, pais: string, textoBuscado: string): Promise<Encontradas> {
  const tope = LIMITES_DE_LA_COMUNIDAD.hilosPorPagina;
  // Primero, que el país tenga su búsqueda: un ajuste que falta rechaza la
  // acción (CV306). Va aparte porque, dentro de la consulta de abajo, Postgres
  // puede recorrer primero las publicaciones del país y, si no hay ninguna, no
  // llegar a pedir la configuración. Que rechace no puede depender del plan.
  await t.consultar("select comunidad.busqueda_de($1)", [pais]);
  const filas = await t.consultar(`
  select h.raiz_id::text as raiz_id, h.tipo_codigo, a.espacio_codigo, a.espacio_tipo_codigo, a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo, a.texto,
         a.autoria_codigo, a.perfil_id::text as perfil_id, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo,
         a.firma_de_guia_rubro_codigo, a.firma_de_guia_region_codigo,
         case when t.es_visible then a.firma_de_guia_tamano_codigo end as firma_de_guia_tamano_codigo,
         a.origen_codigo, h.respuestas, h.personas, h.puntaje::text as clave,
         (extract(epoch from h.publicado_en) * 1000)::int8::text as publicado_ms,
         e.respuesta_id is not null as tiene_elegida, coalesce(ea.autoria_codigo = 'equipo', false) as elegida_del_equipo
  from (select comunidad.para_buscar(comunidad.busqueda_de($1), $2) as q offset 0) consulta
  cross join comunidad.aporte a
  join comunidad.hilo h on h.raiz_id = a.id and h.es_principal and h.esta_en_circulacion
  left join comunidad.tamano t on t.codigo = a.firma_de_guia_tamano_codigo
  left join comunidad.respuesta_elegida e on e.id = h.raiz_id
  left join comunidad.aporte ea on ea.id = e.respuesta_id
  where a.pais_codigo = $1 and a.busqueda is not null and a.busqueda @@ consulta.q
  order by ts_rank(a.busqueda, consulta.q) desc, h.puntaje desc, a.id desc
  limit $3`, [pais, textoBuscado, tope + 1]);
  return { hilos: await conSuPrimeraRespuesta(t, filas.slice(0, tope).map(hiloDe)), hayMas: filas.length > tope };
}

// ---------------------------------------------------------------------------
// Los espacios, la apertura y cómo se presenta cada perfil
// ---------------------------------------------------------------------------

export interface Espacio {
  readonly codigo: string;
  readonly tipo: TipoDeEspacio;
  /** Lo que el espacio dice de quien publica en él: el rubro de uno de rubro, la región de uno de región. */
  readonly rubro: string | null;
  readonly region: string | null;
  /** Si todavía se usa. Uno archivado ya no sale en el índice, pero lo que se publicó ahí sigue. */
  readonly vivo: boolean;
}

/** Todos los espacios del país, también los archivados: primero los temas, después los rubros, las regiones y lo demás. */
export async function listarEspacios(t: Transaccion, pais: string): Promise<readonly Espacio[]> {
  const filas = await t.consultar(`
  select e.codigo, e.tipo_codigo, e.rubro_codigo, e.region_codigo, e.archivado_en is null as vivo
  from comunidad.espacio e
  where e.pais_codigo = $1
  order by case e.tipo_codigo when 'tema' then 1 when 'rubro' then 2 when 'region' then 3 else 4 end, e.orden, e.codigo`, [pais]);
  return filas.map((f) => ({
    codigo: texto(f, "codigo"),
    tipo: unoDe(f, "tipo_codigo", TIPOS_DE_ESPACIO),
    rubro: textoONulo(f, "rubro_codigo"),
    region: textoONulo(f, "region_codigo"),
    vivo: booleano(f, "vivo"),
  }));
}

/** Lo que va en la lista de páginas de los buscadores. */
export interface LoDelMapa {
  /** Las publicaciones en circulación, de la más nueva a la más vieja, hasta el tope. */
  readonly publicaciones: readonly string[];
  /** Los espacios vivos con algo publicado en circulación: uno vacío no es una página para buscar. */
  readonly espaciosConPublicaciones: ReadonlySet<string>;
}

/**
 * Lo del país para la lista de páginas de los buscadores. Las publicaciones
 * usan el índice de «Lo nuevo» (hilo_lo_nuevo); cada espacio, una consulta al
 * índice de su lista (hilo_lo_nuevo_en_el_espacio), que se detiene en la primera fila.
 */
export async function listarParaElMapa(t: Transaccion, pais: string): Promise<LoDelMapa> {
  const filas = await t.consultar(`
  select h.raiz_id::text as raiz_id
  from comunidad.hilo h
  where h.pais_codigo = $1 and h.esta_en_circulacion and h.es_principal
  order by h.publicado_en desc, h.raiz_id desc
  limit $2`, [pais, LIMITES_DE_LA_COMUNIDAD.paginasEnElMapa]);
  const espacios = await t.consultar(`
  select e.codigo
  from comunidad.espacio e
  where e.pais_codigo = $1 and e.archivado_en is null
    and exists (select 1 from comunidad.hilo h where h.pais_codigo = e.pais_codigo and h.espacio_codigo = e.codigo and h.esta_en_circulacion)`, [pais]);
  return { publicaciones: filas.map((f) => texto(f, "raiz_id")), espaciosConPublicaciones: new Set(espacios.map((f) => texto(f, "codigo"))) };
}

/**
 * Los espacios de un rubro o de una región donde cada perfil tiene algo
 * publicado en circulación (decisión h). Lo que su descripción diga se calla en
 * toda página si alguno de esos espacios dice algo que ella no dice: su nombre
 * une sus publicaciones, así que se decide por persona y no por publicación.
 * Usa el índice de lo publicado por cada perfil (aporte_del_perfil).
 */
export async function espaciosDeCadaPerfil(t: Transaccion, perfiles: readonly string[]): Promise<ReadonlyMap<string, readonly EspacioDeLaPublicacion[]>> {
  const resultado = new Map<string, EspacioDeLaPublicacion[]>();
  const unicos = [...new Set(perfiles)];
  for (let desde = 0; desde < unicos.length; desde += LIMITES_DE_LA_COMUNIDAD.perfilesPorLlamada) {
    const parte = unicos.slice(desde, desde + LIMITES_DE_LA_COMUNIDAD.perfilesPorLlamada);
    const filas = await t.consultar(`
  select distinct a.perfil_id::text as perfil_id, x.codigo as espacio_codigo, x.tipo as espacio_tipo_codigo
  from comunidad.aporte a
  cross join lateral (values (a.espacio_codigo, a.espacio_tipo_codigo), (a.segundo_espacio_codigo, a.segundo_espacio_tipo_codigo)) as x (codigo, tipo)
  where a.perfil_id = any ($1::uuid[]) and a.nivel = 0 and a.texto is not null and x.tipo in ('rubro', 'region')`, [parte]);
    for (const f of filas) {
      const perfil = texto(f, "perfil_id");
      const lista = resultado.get(perfil) ?? [];
      lista.push(espacioDe(f));
      resultado.set(perfil, lista);
    }
  }
  return resultado;
}

/** Si la comunidad del país está abierta para leer (comunidad.apertura). Sin fila, está cerrada. */
export async function permiteLeer(t: Transaccion, pais: string): Promise<boolean> {
  const [f] = await t.consultar("select comunidad.permite_leer($1) as abierta", [pais]);
  return f !== undefined && booleano(f, "abierta");
}

/**
 * La zona horaria principal del país (nucleo.pais.zona_horaria, America/Lima en
 * el Perú): con ella se cuentan hoy y ayer en las páginas (EX-19), como el día
 * del correo. Sin ella, la base responde ajuste_faltante (CV306).
 */
export async function zonaDelPais(t: Transaccion, pais: string): Promise<string> {
  const [f] = await t.consultar("select comunidad.zona_del_pais($1) as zona", [pais]);
  if (f === undefined) throw new Error("comunidad.zona_del_pais no respondió");
  return texto(f, "zona");
}
