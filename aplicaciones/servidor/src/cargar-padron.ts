// La carga de cada día del padrón reducido de la SUNAT (R9, T28; plan de R9,
// decisión 7). Corre en GitHub Actions: baja el archivo, lo lee en flujo, arma
// el mapa de 2 bits por RUC en memoria (unos 50 MB) y deja en la base solo los
// bloques que cambiaron, con el rol coddvisor_padron.
//
// Contrato:
// - Antes de leer el archivo pide a la base, en una transacción corta, los RUC
//   de empresa con negocio: de esos guarda además la razón social (R29). Nunca
//   el de una persona natural: la base no lo entrega y aquí se vuelve a filtrar.
// - Después lee y revisa todo, y escribe en una sola transacción: queda el
//   padrón nuevo entero o el de antes entero. Una carga cortada no deja nada y
//   la siguiente la hace completa.
// - El mismo archivo dos veces no cambia nada. Dos cargas a la vez: la base
//   niega la segunda.
// - Un archivo raro no carga (PadronRaro): además de su forma, frena que más de
//   uno de cada mil venga con un estado desconocido o en una línea rota. El
//   registro es público: ni los mensajes ni lo que se anota llevan un RUC ni un
//   nombre.
import { createHash, randomUUIDv7 } from "node:crypto";
import { Readable } from "node:stream";
import { BYTES_POR_BLOQUE, bloqueDe, leerDeBloque, ponerEnBloque } from "@coddvisor/base";
import { baseDirecta, DireccionMalEscrita } from "./base-directa.ts";
import { leerZipPorLineas } from "./leer-zip.ts";
import { URL_DEL_PADRON } from "./medir-padron.ts";
import { PADRON, type PreguntarALaBase } from "./paises.ts";

/** Cuánto puede cambiar el número de filas de una carga a la siguiente. */
const CAMBIO_MAXIMO_DE_FILAS = 0.05;
/**
 * Qué parte puede venir sin entenderse: un estado desconocido o una línea rota.
 * El padrón de verdad trae menos de uno de cada diez mil (T21). Siempre se
 * perdona una, para que un archivo chico no dependa de la división.
 */
const PARTE_SIN_ENTENDER = 0.001;
/** Cuántos bloques van en cada envío a la base: 1,6 MB. */
const BLOQUES_POR_ENVIO = 200;

/** El archivo no es el padrón que se espera: no se carga nada. */
export class PadronRaro extends Error {
  override readonly name = "PadronRaro";
}

/** La base como la usa la carga: una transacción, como coddvisor_padron. */
export interface BaseDelPadron {
  enTransaccion<T>(fn: (preguntar: PreguntarALaBase) => Promise<T>): Promise<T>;
}

export interface Carga {
  readonly zip: AsyncIterable<Buffer | Uint8Array>;
  /** El día del padrón en el Perú, AAAA-MM-DD. */
  readonly fechaDelPadron: string;
  /** El momento exacto en que se publicó. Si falta, el comienzo de ese día. */
  readonly publicadoEn?: string;
  readonly base: BaseDelPadron;
  /** Los RUC que todo padrón trae activos y habidos. Si falta, los del país. */
  readonly conocidos?: readonly string[];
}

export type ResultadoDeLaCarga =
  | { readonly resultado: "sin_cambios" }
  | {
      readonly resultado: "cargado";
      readonly filas: number;
      /** Cuántas filas son de empresa y no de una persona natural. */
      readonly filasDeEmpresa: number;
      readonly sinReconocer: number;
      readonly lineasRotas: number;
      /** Cuántas razones sociales de negocios se guardaron o cambiaron. */
      readonly razonesSociales: number;
      /** Cuántos bloques cambiaron en la base. */
      readonly bloques: number;
      readonly vigenteHasta: string;
    };

interface Bloque {
  readonly tramo: string;
  readonly bloque: number;
  readonly bits: Uint8Array;
}

interface Mapa {
  readonly bloques: ReadonlyMap<string, Bloque>;
  /** RUC distintos. */
  readonly filas: number;
  readonly filasDeEmpresa: number;
  /** La razón social de los RUC buscados que se pudo leer. */
  readonly razones: ReadonlyMap<string, string>;
  readonly sinReconocer: number;
  readonly lineasRotas: number;
  readonly huella: string;
}

const clave = (tramo: string, bloque: number) => `${tramo}:${bloque}`;
/** La misma huella que da nucleo.padron_huellas. Solo compara: no protege nada. */
const md5 = (bits: Uint8Array) => createHash("md5").update(bits).digest("hex");

/** Lee el archivo entero, arma el mapa y se queda con la razón social de los buscados. */
async function armarMapa(
  zip: AsyncIterable<Buffer | Uint8Array>,
  buscados: ReadonlySet<string>,
): Promise<Mapa> {
  const bloques = new Map<string, Bloque>();
  const razones = new Map<string, string>();
  let filas = 0;
  let filasDeEmpresa = 0;
  let sinReconocer = 0;
  let lineasRotas = 0;
  let encabezado: boolean | null = null;

  const lineaNueva = (l: string) => {
    if (encabezado === null) {
      encabezado = PADRON.esEncabezado(l);
      return;
    }
    if (PADRON.estaRota(l)) lineasRotas += 1;
    const uno = PADRON.leerLinea(l);
    if (!uno) return;
    if (!uno.conocido) sinReconocer += 1;
    const identificador = PADRON.identificadorDe(l);
    // Con un estado que no se entiende, las columnas están corridas y lo que
    // parece el nombre puede ser una parte.
    if (uno.conocido && buscados.has(identificador)) {
      const razon = PADRON.razonSocialDe(l);
      if (razon) razones.set(identificador, razon);
    }
    const bloque = bloqueDe(uno.numero);
    let suyo = bloques.get(clave(uno.tramo, bloque));
    if (!suyo) {
      suyo = { tramo: uno.tramo, bloque, bits: new Uint8Array(BYTES_POR_BLOQUE) };
      bloques.set(clave(uno.tramo, bloque), suyo);
    }
    const antes = leerDeBloque(suyo.bits, uno.numero);
    if (antes === PADRON.estados.noExiste) {
      filas += 1;
      if (!PADRON.esDePersonaNatural(identificador)) filasDeEmpresa += 1;
    }
    // Un RUC repetido: manda lo que menos deja publicar.
    if (uno.estado > antes) ponerEnBloque(suyo.bits, uno.numero, uno.estado);
  };

  const leido = await leerZipPorLineas(zip, lineaNueva).catch((e: unknown) => {
    // Los motivos del lector del ZIP no traen nada de lo leído.
    throw new PadronRaro(`El archivo no se pudo leer: ${(e as Error).message}`);
  });

  if (!encabezado) throw new PadronRaro("El archivo no trae el encabezado del padrón reducido.");
  if (!leido.crcCalza || leido.bytesSinComprimir !== leido.bytesPrometidos)
    throw new PadronRaro("El contenido no calza con lo que promete el archivo.");
  const tope = Math.max(1, filas * PARTE_SIN_ENTENDER);
  if (sinReconocer > tope || lineasRotas > tope)
    throw new PadronRaro(
      `De ${filas} filas, ${sinReconocer} traen un estado desconocido y ${lineasRotas} líneas vienen rotas.`,
    );
  return {
    bloques,
    filas,
    filasDeEmpresa,
    razones,
    sinReconocer,
    lineasRotas,
    huella: leido.huella,
  };
}

/** Los RUC que siempre están tienen que venir activos y habidos. */
function revisarConocidos(mapa: Mapa, conocidos: readonly string[]): void {
  const faltan = conocidos.filter((ruc) => {
    const donde = PADRON.donde(ruc);
    const bits = donde && mapa.bloques.get(clave(donde.tramo, bloqueDe(donde.numero)))?.bits;
    return !bits || leerDeBloque(bits, donde.numero) !== PADRON.estados.activoYHabido;
  });
  if (faltan.length)
    throw new PadronRaro(
      `${faltan.length} de los ${conocidos.length} RUC que siempre están no vienen activos y habidos.`,
    );
}

/**
 * Sin tope, una carga con la conexión colgada se quedaría con el candado y las
 * siguientes no entrarían. Entre dos sentencias solo se calcula. El de cada
 * sentencia se dice aquí para no depender del que traiga la base: con muchos
 * negocios, uno más corto cortaría la carga y el padrón no se renovaría.
 */
async function ponerLimites(preguntar: PreguntarALaBase): Promise<void> {
  await preguntar("set local idle_in_transaction_session_timeout = '60s'", []);
  await preguntar("set local transaction_timeout = '15min'", []);
  await preguntar("set local statement_timeout = '15min'", []);
}

export async function cargarPadron(carga: Carga): Promise<ResultadoDeLaCarga> {
  const pedidos = (await carga.base.enTransaccion(async (preguntar) => {
    await ponerLimites(preguntar);
    return preguntar(
      "select identificador from empleo.padron_identificadores_con_negocio($1) as identificador",
      [PADRON.pais],
    );
  })) as readonly { identificador: string }[];
  const buscados = new Set(
    pedidos.map((p) => p.identificador).filter((i) => !PADRON.esDePersonaNatural(i)),
  );
  const mapa = await armarMapa(carga.zip, buscados);
  revisarConocidos(mapa, carga.conocidos ?? PADRON.conocidos);

  return carga.base.enTransaccion(async (preguntar) => {
    await ponerLimites(preguntar);
    const [anterior] = (await preguntar(
      "select huella, filas, fecha_del_padron::text as fecha from nucleo.padron_tomar_la_carga($1)",
      [PADRON.pais],
    )) as readonly { huella: string; filas: number; fecha: string }[];
    // El mismo archivo con una fecha más nueva sí se anota: es lo que dice que
    // el padrón sigue vigente.
    if (anterior?.huella === mapa.huella && carga.fechaDelPadron <= anterior.fecha)
      return { resultado: "sin_cambios" } as const;
    if (anterior && Math.abs(mapa.filas - anterior.filas) > anterior.filas * CAMBIO_MAXIMO_DE_FILAS)
      throw new PadronRaro(
        `Trae ${mapa.filas} filas y el anterior ${anterior.filas}: cambia más de un 5 %.`,
      );

    // Solo lo que cambió. Un bloque que ya no tiene ningún RUC sube vacío.
    const [vacio] = (await preguntar("select md5($1::bytea) as huella", [
      new Uint8Array(BYTES_POR_BLOQUE),
    ])) as readonly { huella: string }[];
    const guardados = (await preguntar(
      "select tramo, bloque, huella from nucleo.padron_huellas($1)",
      [PADRON.pais],
    )) as readonly { tramo: string; bloque: number; huella: string }[];
    const huellas = new Map(guardados.map((g) => [clave(g.tramo, g.bloque), g.huella]));
    const nuevos = [...mapa.bloques.values()].filter(
      (b) => huellas.get(clave(b.tramo, b.bloque)) !== md5(b.bits),
    );
    const vaciados = guardados
      .filter((g) => !mapa.bloques.has(clave(g.tramo, g.bloque)) && g.huella !== vacio?.huella)
      .map((g) => ({ tramo: g.tramo, bloque: g.bloque, bits: new Uint8Array(BYTES_POR_BLOQUE) }));
    const cambios = [...nuevos, ...vaciados];

    for (let i = 0; i < cambios.length; i += BLOQUES_POR_ENVIO) {
      const envio = cambios.slice(i, i + BLOQUES_POR_ENVIO);
      await preguntar("select nucleo.padron_subir($1, $2::text[], $3::int[], $4::bytea)", [
        PADRON.pais,
        envio.map((b) => b.tramo),
        envio.map((b) => b.bloque),
        new Uint8Array(Buffer.concat(envio.map((b) => b.bits))),
      ]);
    }
    const [anotada] = (await preguntar(
      "select nucleo.padron_anotar_carga($1, $2, $3, $4, $5, $6, $7)::text as vigente_hasta",
      [
        randomUUIDv7(),
        PADRON.pais,
        carga.fechaDelPadron,
        mapa.huella,
        mapa.filas,
        mapa.sinReconocer,
        carga.publicadoEn ?? `${carga.fechaDelPadron}T00:00:00Z`,
      ],
    )) as readonly { vigente_hasta: string }[];
    // Al final: toma la fila de cada empresa que cambia, y una corrección del RUC
    // espera lo menos posible. La que no se pudo leer va en null y queda mirada.
    const identificadores = [...buscados];
    const cambiadas = await preguntar(
      "select identificador from empleo.padron_anotar_razones_sociales($1, $2::text[], $3::text[]) as identificador",
      [PADRON.pais, identificadores, identificadores.map((i) => mapa.razones.get(i) ?? null)],
    );
    // Lo publicado copia la razón social: cada módulo escribe sus tablas.
    await preguntar("select empleo.padron_publicar_razones_sociales($1)", [PADRON.pais]);
    return {
      resultado: "cargado",
      filas: mapa.filas,
      filasDeEmpresa: mapa.filasDeEmpresa,
      sinReconocer: mapa.sinReconocer,
      lineasRotas: mapa.lineasRotas,
      razonesSociales: cambiadas.length,
      bloques: cambios.length,
      vigenteHasta: anotada?.vigente_hasta ?? "",
    } as const;
  });
}

/** El día del Perú que dice la fecha en que SUNAT cambió el archivo (Last-Modified). */
export function fechaDelPadronDe(modificado: string): string {
  const cuando = new Date(modificado);
  if (Number.isNaN(cuando.getTime()))
    throw new PadronRaro("SUNAT no dice de qué fecha es el archivo: no se sabe hasta cuándo vale.");
  return new Intl.DateTimeFormat("en-CA", { timeZone: PADRON.zona }).format(cuando);
}

/** La base de verdad: un rol de entrada que solo puede tomar coddvisor_padron. */
export function baseDelPadronEnPostgres(
  url: string,
  certificado?: string,
): BaseDelPadron & { cerrar(): Promise<void> } {
  const sql = baseDirecta(url, certificado);
  return {
    async enTransaccion<T>(fn: (preguntar: PreguntarALaBase) => Promise<T>) {
      const r = await sql.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_padron");
        return fn(async (texto, params) => [...(await tx.unsafe(texto, [...params] as never[]))]);
      });
      return r as T;
    },
    cerrar: () => sql.end(),
  };
}

/** Desde un flujo de GitHub: `node src/cargar-padron.ts`. */
if (import.meta.main) {
  const url = process.env.BASE_DE_DATOS_URL_PADRON;
  if (!url) {
    console.error("Falta BASE_DE_DATOS_URL_PADRON: la dirección del rol que carga el padrón.");
    process.exit(1);
  }
  let base: ReturnType<typeof baseDelPadronEnPostgres> | undefined;
  try {
    base = baseDelPadronEnPostgres(url);
    const r = await fetch(process.env.PADRON_URL || URL_DEL_PADRON, {
      headers: { "user-agent": "coddvisor-cargar-padron" },
      signal: AbortSignal.timeout(30 * 60_000),
    });
    if (r.status !== 200 || !r.body) throw new PadronRaro(`SUNAT respondió ${r.status}.`);
    // Una redirección a una dirección sin cifrar dejaría cambiar el archivo en el camino.
    if (new URL(r.url).protocol !== "https:")
      throw new PadronRaro("La descarga terminó en una dirección sin cifrar.");
    const modificado = r.headers.get("last-modified") ?? "";
    const fechaDelPadron = fechaDelPadronDe(modificado);
    const resultado = await cargarPadron({
      publicadoEn: new Date(modificado).toISOString(),
      zip: Readable.fromWeb(r.body as never) as AsyncIterable<Buffer>,
      fechaDelPadron,
      base,
    });
    console.log(JSON.stringify(resultado));
  } catch (e) {
    // Solo el motivo: un error de la base puede traer los datos enviados.
    const { code, cause } = e as { code?: unknown; cause?: { code?: unknown } };
    const codigo = code ?? cause?.code;
    console.error(
      e instanceof PadronRaro || e instanceof DireccionMalEscrita
        ? `${e.name}: ${e.message}`
        : `La carga falló${typeof codigo === "string" ? ` (${codigo})` : ""}. El padrón anterior sigue como estaba.`,
    );
    process.exitCode = 1;
  } finally {
    await base?.cerrar();
  }
}
