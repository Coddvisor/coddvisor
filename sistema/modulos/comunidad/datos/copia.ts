/**
 * Las puertas de la copia de las preguntas de las guías (comunidad-etapa-2.md,
 * sección 10), firmadas como el servicio: tomar la copia, recibir una pregunta
 * entera, poner al día el «A mí también me pasa» de una liviana, apartar la que
 * cambió y no entró, quitar la que el sitio ya no publica y terminar la copia.
 *
 * Promete:
 *   - cada función hace una sola llamada a su puerta, con los campos firmados en
 *     el orden que espera la base (una prueba lo exige);
 *   - lo que el sitio manda vacío ("") se firma y se manda como nada: la base no
 *     distingue un texto vacío de uno que no vino;
 *   - copiasEnCirculacion lee solo lo común: qué preguntas del sitio están
 *     copiadas y a la vista, con su «A mí también me pasa».
 * Asume: quien llama le da a cada una su propia transacción (CV324), nunca la de
 * una página.
 */
import type { Transaccion } from "#nucleo";
import { campoEntero, campoEntero64, campoEntero64Opcional, campoTexto, campoTextoOpcional, campoUuid, type Firmador } from "#modulos/identidad";
import { entero, enteroONulo, texto } from "./filas.ts";

/** Lo que la copia que la tomó necesita para trabajar y para terminar. */
export interface CopiaTomada {
  /** La seña con que se termina: la hora de la toma, en milisegundos. */
  readonly tomadaMs: number;
  /** Desde qué marca del sitio basta lo liviano, en milisegundos. null: todo viaja entero. */
  readonly livianoHastaMs: number | null;
}

/** Una pregunta que el sitio manda entera, ya revisada su forma. */
export interface PreguntaDelSitio {
  readonly id: string;
  readonly ruta: string;
  readonly texto: string;
  readonly firmaNombre: string | null;
  readonly firmaRol: string | null;
  readonly firmaRubro: string | null;
  readonly firmaRegion: string | null;
  readonly firmaTamano: string | null;
  readonly respuesta: string;
  readonly publicadaMs: number;
  readonly cambiadaMs: number;
  readonly tambien: number;
}

const vacioEsNada = (valor: string | null): string | null => (valor === null || valor === "" ? null : valor);

/** Si le toca a esta copia del servicio copiar ahora. null si no le toca. */
export async function tomarLaCopia(t: Transaccion, firmar: Firmador, pais: string): Promise<CopiaTomada | null> {
  const f = await firmar("comunidad_tomar_la_copia_de_guias", [campoTexto(pais)]);
  const [fila] = await t.consultar(`
  select c.tomada_ms::text as tomada_ms, c.liviano_hasta_ms::text as liviano_hasta_ms
  from comunidad.tomar_la_copia_de_guias($1, $2, $3, $4) c`, [pais, f.venceS, f.numero, f.firma]);
  if (fila === undefined) return null;
  return { tomadaMs: entero(fila, "tomada_ms"), livianoHastaMs: enteroONulo(fila, "liviano_hasta_ms") };
}

/** Copia o pone al día una pregunta que el sitio manda entera, con su respuesta del equipo. */
export async function recibirDeGuia(t: Transaccion, firmar: Firmador, pais: string, p: PreguntaDelSitio): Promise<void> {
  const firma = [p.firmaNombre, p.firmaRol, p.firmaRubro, p.firmaRegion, p.firmaTamano].map(vacioEsNada);
  const f = await firmar("comunidad_recibir_de_guia", [
    campoUuid(p.id), campoTexto(pais), campoTexto(p.ruta), campoTexto(p.texto),
    ...firma.map(campoTextoOpcional),
    campoTexto(p.respuesta), campoEntero64(p.publicadaMs), campoEntero64(p.cambiadaMs), campoEntero(p.tambien),
  ]);
  await t.consultar(`
  select comunidad.recibir_de_guia($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::bigint, $12::bigint, $13::integer, $14, $15, $16)`,
  [p.id, pais, p.ruta, p.texto, ...firma, p.respuesta, p.publicadaMs, p.cambiadaMs, p.tambien, f.venceS, f.numero, f.firma]);
}

/**
 * Sube el «A mí también me pasa» de una pregunta que viajó liviana. false si no
 * está copiada, o lo copiado es más viejo que su marca: entonces tiene que
 * viajar entera la vez siguiente.
 */
export async function tambienDeGuia(t: Transaccion, firmar: Firmador, pais: string, id: string, cambiadaMs: number, tambien: number): Promise<boolean> {
  const f = await firmar("comunidad_tambien_de_guia", [campoUuid(id), campoTexto(pais), campoEntero64(cambiadaMs), campoEntero(tambien)]);
  const [fila] = await t.consultar(`
  select case when comunidad.tambien_de_guia($1::uuid, $2, $3::bigint, $4::integer, $5, $6, $7) then 1 else 0 end as hizo`,
  [id, pais, cambiadaMs, tambien, f.venceS, f.numero, f.firma]);
  if (fila === undefined) throw new TypeError("La puerta del «A mí también me pasa» no respondió.");
  return entero(fila, "hizo") === 1;
}

/**
 * Avisa que el cambio del sitio con esa marca no entró. Si lo copiado es más
 * viejo, la pregunta y su respuesta esperan fuera de circulación, sin su texto,
 * hasta que entre ese cambio u otro más nuevo. true solo si sacó algo de la vista
 * ahora; false si no había nada a la vista que apartar: nunca se copió, ya se
 * quitó, ya esperaba, o lo copiado es esa versión o una más nueva.
 */
export async function apartarDeGuia(t: Transaccion, firmar: Firmador, pais: string, id: string, cambiadaMs: number): Promise<boolean> {
  const f = await firmar("comunidad_apartar_de_guia", [campoUuid(id), campoTexto(pais), campoEntero64(cambiadaMs)]);
  const [fila] = await t.consultar(`
  select case when comunidad.apartar_de_guia($1::uuid, $2, $3::bigint, $4, $5, $6) then 1 else 0 end as hizo`,
  [id, pais, cambiadaMs, f.venceS, f.numero, f.firma]);
  if (fila === undefined) throw new TypeError("La puerta para apartar una pregunta no respondió.");
  return entero(fila, "hizo") === 1;
}

/** Saca de circulación la pregunta que el sitio ya no publica, con su respuesta. */
export async function quitarDeGuia(t: Transaccion, firmar: Firmador, pais: string, id: string): Promise<void> {
  const f = await firmar("comunidad_quitar_de_guia", [campoUuid(id), campoTexto(pais)]);
  await t.consultar("select comunidad.quitar_de_guia($1::uuid, $2, $3, $4, $5)", [id, pais, f.venceS, f.numero, f.firma]);
}

/**
 * Avisa que la copia leyó la lista entera: la marca más nueva que vio y la más
 * vieja de lo que falló, en milisegundos. false si otra la tomó después.
 */
export async function terminarLaCopia(t: Transaccion, firmar: Firmador, pais: string, tomadaMs: number, vistaMs: number | null, fallidaMs: number | null): Promise<boolean> {
  const f = await firmar("comunidad_terminar_la_copia_de_guias",
    [campoTexto(pais), campoEntero64(tomadaMs), campoEntero64Opcional(vistaMs), campoEntero64Opcional(fallidaMs)]);
  const [fila] = await t.consultar(`
  select case when comunidad.terminar_la_copia_de_guias($1, $2::bigint, $3::bigint, $4::bigint, $5, $6, $7) then 1 else 0 end as hizo`,
  [pais, tomadaMs, vistaMs, fallidaMs, f.venceS, f.numero, f.firma]);
  if (fila === undefined) throw new TypeError("La puerta para terminar la copia no respondió.");
  return entero(fila, "hizo") === 1;
}

/** Cuántas preguntas copiadas lee cada página de copiasEnCirculacion. */
const COPIAS_POR_PAGINA = 1000;

/**
 * Las preguntas del sitio copiadas y a la vista en un país, por su id en el
 * sitio, con su «A mí también me pasa». Lo que salió de circulación no está.
 */
export async function copiasEnCirculacion(t: Transaccion, pais: string, porPagina: number = COPIAS_POR_PAGINA): Promise<ReadonlyMap<string, number>> {
  // Por cursor, de a páginas (02-base-de-datos.md, regla 1): el mapa entero sí
  // vive en memoria, una fila por pregunta copiada, y es lo que la copia compara.
  const copias = new Map<string, number>();
  let despues = "";
  for (;;) {
    const filas = await t.consultar(`
  select a.origen_clave, a.tambien_en_la_guia
  from comunidad.aporte a
  where a.pais_codigo = $1 and a.origen_codigo = 'guia' and a.tipo_codigo = 'pregunta' and a.texto is not null and a.origen_clave > $2
  order by a.origen_clave
  limit $3`, [pais, despues, porPagina]);
    for (const f of filas) copias.set(texto(f, "origen_clave"), entero(f, "tambien_en_la_guia"));
    const ultima = filas.at(-1);
    if (ultima === undefined || filas.length < porPagina) return copias;
    despues = texto(ultima, "origen_clave");
  }
}

