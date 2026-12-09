/**
 * La copia de las preguntas de las guías (comunidad-etapa-2.md, sección 10): lee
 * del sitio todas las preguntas publicadas, de a páginas, y las copia en la
 * comunidad por las puertas firmadas de la base.
 *
 * Promete:
 *   - corre solo si la base dice que le toca (comunidad.tomar_la_copia_de_guias):
 *     una sola copia por hora entre todas las copias del servicio;
 *   - cada pregunta va en su propia transacción: lo que falla en una se anota sin
 *     sus datos y la copia sigue. Lo que se arregla de este lado (la base, la
 *     red, una guía que la comunidad no conoce, CV330) vuelve a viajar entera la
 *     vez siguiente; un texto nuevo que la comunidad no acepta (CV312, CV327),
 *     cuando el sitio lo corrige, porque eso mueve su marca;
 *   - una pregunta que no entra, sea por lo que sea, se aparta con su marca
 *     (comunidad.apartar_de_guia): si la comunidad mostraba una versión más
 *     vieja, esa deja de verse, sin guardar su texto, hasta que entre ese cambio u
 *     otro más nuevo. Así no queda a la vista lo que el equipo corrigió en el
 *     sitio, por ejemplo un DNI. Lo que nunca se copió no tiene nada que apartar.
 *     Sin una marca legible no hay con qué comparar: se anota, y todo vuelve a
 *     viajar entero. De lo liviano, lo descubre solo si llama a la base (abajo);
 *   - quita lo que el sitio ya no publica solo después de leer la lista entera,
 *     hasta la página sin «siguiente». Si el sitio no responde, responde algo sin
 *     forma o se pasa el tiempo, no quita nada ni termina la copia: la comunidad
 *     sigue mostrando lo que ya tenía, y la copia vuelve a correr en una hora;
 *   - una lista vacía no quita nada, ni una a la que le faltan más de
 *     salidasComoMuchoPorVuelta: es más probable un sitio mal configurado que
 *     uno que archivó todo de golpe. Lo quitado no vuelve;
 *   - de lo liviano, llama a la base solo si el «A mí también me pasa» del sitio
 *     es más grande que el copiado: la mayoría de las horas, casi nada.
 * Asume: lo llama la ruta de la copia (rutas.ts), que responde cuando termina; la
 * espera el reloj del repartidor, nunca una persona.
 */
import { esperarRespuestaDe, falloDeAfuera, leerConTope } from "#modulos/identidad";
import type { Firmador } from "#modulos/identidad";
import {
  apartarDeGuia, copiasEnCirculacion, quitarDeGuia, recibirDeGuia, tambienDeGuia, terminarLaCopia, tomarLaCopia, type PreguntaDelSitio,
} from "#modulos/comunidad";
import { prestar, type Repartidor } from "../base/conexion.ts";

export const LIMITES_DE_LA_COPIA = {
  /** Cuánto se espera al sitio por una página, en milisegundos. */
  esperaPorPaginaMs: 15_000,
  /**
   * La página más larga que se lee, en bytes. El sitio admite 600 letras de
   * pregunta y 3000 de respuesta: en el peor caso, unos 7,5 KB por pregunta, y
   * 2000 (el tope de su ajuste) dan unos 15 MB.
   */
  largoMaximoDeUnaPagina: 20_971_520,
  /** Cuántas páginas se leen como mucho. Si hay más, la lista no tiene fin. */
  paginasComoMucho: 500,
  /**
   * Cuántas preguntas se quitan, como mucho, en una vuelta. Lo quitado no vuelve,
   * y una lista equivocada (otra base del sitio, una función que corta antes)
   * parecería entera: si faltan más que esto, no se quita ninguna y se anota.
   * El equipo archiva unas pocas por semana.
   */
  salidasComoMuchoPorVuelta: 25,
  /**
   * Cuánto puede durar una copia, en milisegundos. Una función de Supabase vive
   * como mucho 150 s en el plan gratuito (supabase.com/docs/guides/functions/limits):
   * pasado esto, la copia se corta sin terminar, y la siguiente, una hora
   * después, empieza de nuevo. Con unos 15 ms por pregunta entera, alcanza para
   * unas 8000 en la primera copia; después casi todo viaja liviano.
   */
  duracionMaximaMs: 120_000,
} as const;

/** El nombre de la función del sitio y la ruta de su API (PostgREST). */
const FUNCION_DEL_SITIO = "/rest/v1/rpc/sitio_preguntas_para_la_comunidad";
const TIPO_JSON = "application/json";
const UTF8 = new TextDecoder("utf-8", { fatal: true });
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Una marca de Postgres en ISO 8601: con sus microsegundos, o sin fracción.
const MARCA = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/;

export interface OpcionesDeLaCopia {
  readonly repartidor: Repartidor;
  readonly firmar: Firmador;
  readonly pais: string;
  /** La base del sitio: su dirección (https://<proyecto>.supabase.co) y su clave pública. */
  readonly sitio: { readonly direccion: string; readonly clavePublica: string };
  /** Quien le hace los pedidos al sitio. Por omisión, fetch. */
  readonly pedir?: (pedido: Request) => Promise<Response>;
  /** La hora en milisegundos. */
  readonly reloj: () => number;
  /** Recibe lo que falló adentro, sin los datos. */
  readonly anotar: (error: unknown) => void;
}

/** Por qué una copia se cortó sin terminar. */
export type Motivo = "la_base_fallo" | "el_sitio_fallo" | "sin_forma" | "sin_fin" | "se_paso_el_tiempo";

/** Lo que hizo una copia, para el registro y las pruebas. Nunca trae datos de una pregunta. */
export type ResultadoDeLaCopia =
  | { readonly estado: "no_le_toca" }
  | { readonly estado: "cortada"; readonly motivo: Motivo }
  | {
    readonly estado: "terminada";
    readonly enteras: number;
    readonly livianas: number;
    readonly fallidas: number;
    /** Las que cambiaron en el sitio, no entraron y dejaron de verse hasta que entren. */
    readonly apartadas: number;
    readonly quitadas: number;
    /** false si otra copia la tomó mientras esta leía: el corte lo pone la otra. */
    readonly cortePuesto: boolean;
  };

/** Una pregunta de la lista del sitio: entera, o solo lo que cambia sin mover la marca. */
type DeLaLista =
  | { readonly es: "entera"; readonly pregunta: PreguntaDelSitio }
  | { readonly es: "liviana"; readonly id: string; readonly cambiadaMs: number; readonly tambien: number };

interface Pagina {
  readonly preguntas: readonly DeLaLista[];
  readonly siguiente: string | null;
}

/**
 * Lo que falla porque la comunidad no acepta el texto que el sitio publica (CV312,
 * uno que no cumple sus reglas; CV327, uno con lo que parece una dirección web).
 */
const NO_SE_ACEPTA: ReadonlySet<string> = new Set(["CV312", "CV327"]);
const codigoDe = (error: unknown): string => (typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "");

/** Un fallo de la lista del sitio: corta la copia sin terminarla. */
/** El sitio en los códigos de sus fallos: sitio_503, sitio_sin_respuesta. Lo que no tiene forma es una ListaSinForma. */
const SITIO = "sitio";

class ListaSinForma extends Error {
  override readonly name = "ListaSinForma";
}

/** Una marca del sitio en milisegundos, hacia abajo, o null si no tiene forma. */
export function msDeMarca(valor: unknown): number | null {
  if (typeof valor !== "string") return null;
  const m = MARCA.exec(valor);
  if (m === null) return null;
  const [, fecha, fraccion = "", zona] = m;
  const ms = Date.parse(`${fecha ?? ""}.${fraccion.padEnd(3, "0").slice(0, 3)}${zona === "Z" ? "Z" : zona ?? ""}`);
  return Number.isSafeInteger(ms) ? ms : null;
}

const textoONada = (o: Record<string, unknown>, llave: string): string | null => {
  const v = o[llave];
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") throw new ListaSinForma(`«${llave}» no es un texto.`);
  return v;
};
const textoLleno = (o: Record<string, unknown>, llave: string): string => {
  const v = textoONada(o, llave);
  if (v === null || v === "") throw new ListaSinForma(`Falta «${llave}».`);
  return v;
};
const contador = (o: Record<string, unknown>, llave: string): number => {
  const v = o[llave];
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0 || v >= 2 ** 31) throw new ListaSinForma(`«${llave}» no es un número.`);
  return v;
};
const marca = (o: Record<string, unknown>, llave: string): number => {
  const ms = msDeMarca(o[llave]);
  if (ms === null) throw new ListaSinForma(`«${llave}» no es una marca.`);
  return ms;
};

/**
 * Una pregunta de la lista, o falla (ListaSinForma) si no tiene la forma que el
 * sitio promete. Una sola sin forma no corta la lista: se anota como fallida.
 */
export function leerDeLaLista(valor: unknown): DeLaLista {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) throw new ListaSinForma("Una pregunta no es un objeto.");
  const o = valor as Record<string, unknown>;
  const id = o["id"];
  if (typeof id !== "string" || !ID.test(id)) throw new ListaSinForma("Una pregunta no trae su id.");
  const cambiadaMs = marca(o, "cambiada_en");
  const tambien = contador(o, "tambien");
  if (!("texto" in o)) return { es: "liviana", id, cambiadaMs, tambien };
  return {
    es: "entera",
    pregunta: {
      id,
      ruta: textoLleno(o, "ruta"),
      texto: textoLleno(o, "texto"),
      firmaNombre: textoONada(o, "firma_nombre"),
      firmaRol: textoONada(o, "firma_rol"),
      firmaRubro: textoONada(o, "rubro"),
      firmaRegion: textoONada(o, "region"),
      firmaTamano: textoONada(o, "tamano"),
      respuesta: textoLleno(o, "respuesta"),
      publicadaMs: marca(o, "publicada_en"),
      cambiadaMs,
      tambien,
    },
  };
}

/** La lista entera, como la entrega el sitio: lo que tiene forma, y la marca de lo que no. */
function leerPagina(cuerpo: unknown): { pagina: Pagina; sinForma: { readonly id: string; readonly marcaMs: number | null }[] } {
  if (typeof cuerpo !== "object" || cuerpo === null) throw new ListaSinForma("La página no es un objeto.");
  const { preguntas, siguiente } = cuerpo as { preguntas?: unknown; siguiente?: unknown };
  if (!Array.isArray(preguntas)) throw new ListaSinForma("La página no trae su lista.");
  if (siguiente !== null && (typeof siguiente !== "string" || !ID.test(siguiente))) throw new ListaSinForma("La página no dice cuál sigue.");
  const leidas: DeLaLista[] = [];
  const sinForma: { id: string; marcaMs: number | null }[] = [];
  for (const valor of preguntas) {
    try {
      leidas.push(leerDeLaLista(valor));
    } catch (error) {
      if (!(error instanceof ListaSinForma)) throw error;
      // Sin el id no hay cómo saber qué pregunta es: la lista entera queda en duda.
      const id = (valor as { id?: unknown } | null)?.id;
      if (typeof id !== "string" || !ID.test(id)) throw error;
      sinForma.push({ id, marcaMs: msDeMarca((valor as { cambiada_en?: unknown }).cambiada_en) });
    }
  }
  return { pagina: { preguntas: leidas, siguiente }, sinForma };
}

/**
 * Copia las preguntas de las guías, si le toca. Nunca lanza: lo que falla se
 * anota y queda en el resultado.
 */
export async function copiarLasGuias(o: OpcionesDeLaCopia): Promise<ResultadoDeLaCopia> {
  const pedir = o.pedir ?? (async (pedido: Request) => await fetch(pedido));
  const empezo = o.reloj();
  let tomada;
  try {
    tomada = await prestar(o.repartidor, async (t) => await tomarLaCopia(t, o.firmar, o.pais));
  } catch (error) {
    o.anotar(error);
    return { estado: "cortada", motivo: "la_base_fallo" };
  }
  if (tomada === null) return { estado: "no_le_toca" };
  const toma = tomada;

  const desde = toma.livianoHastaMs === null ? null : new Date(toma.livianoHastaMs).toISOString();
  const vistos = new Set<string>();
  let copiadas: ReadonlyMap<string, number> | null = null;
  let vistaMs: number | null = null;
  let fallidaMs: number | null = null;
  let enteras = 0;
  let apartadas = 0;
  let quitadas = 0;
  let livianas = 0;
  let fallidas = 0;
  const bajarElCorte = (marcaMs: number | null): void => {
    // Sin marca, el corte vuelve al principio: todo viaja entero la vez siguiente.
    const ms = marcaMs ?? 0;
    fallidaMs = fallidaMs === null ? ms : Math.min(fallidaMs, ms);
  };
  /**
   * Una pregunta de la lista que no entró. Se aparta con su marca: la base decide
   * si la comunidad mostraba una versión más vieja, y la saca hasta que entre esta
   * u otra más nueva. Si se arregla de este lado, además, baja el corte para que
   * viaje entera la vez siguiente. Sin marca no hay con qué comparar: no se aparta.
   */
  const noEntro = async (id: string, marcaMs: number | null, bajar: boolean): Promise<void> => {
    fallidas += 1;
    if (bajar) bajarElCorte(marcaMs);
    if (marcaMs === null) return;
    try {
      if (await prestar(o.repartidor, async (t) => await apartarDeGuia(t, o.firmar, o.pais, id, marcaMs))) apartadas += 1;
    } catch (error) {
      o.anotar(error);
      // La versión vieja puede seguir a la vista: que viaje entera y se intente otra vez.
      bajarElCorte(marcaMs);
    }
  };
  const vio = (ms: number): void => { vistaMs = vistaMs === null ? ms : Math.max(vistaMs, ms); };

  let despues: string | null = null;
  for (let n = 0; ; n += 1) {
    if (n >= LIMITES_DE_LA_COPIA.paginasComoMucho) return cortada("sin_fin");
    if (o.reloj() - empezo > LIMITES_DE_LA_COPIA.duracionMaximaMs) return cortada("se_paso_el_tiempo");
    let leida;
    try {
      leida = leerPagina(await pedirPagina(despues));
    } catch (error) {
      o.anotar(error);
      return cortada(error instanceof ListaSinForma ? "sin_forma" : "el_sitio_fallo");
    }
    for (const { id, marcaMs } of leida.sinForma) {
      // El sitio la publica, aunque no se entienda: no se quita. Si cambió, se aparta.
      vistos.add(id);
      o.anotar(new ListaSinForma("Una pregunta del sitio no tiene la forma que promete."));
      await noEntro(id, marcaMs, true);
    }
    for (const q of leida.pagina.preguntas) {
      if (o.reloj() - empezo > LIMITES_DE_LA_COPIA.duracionMaximaMs) return cortada("se_paso_el_tiempo");
      const id = q.es === "entera" ? q.pregunta.id : q.id;
      const cambiadaMs = q.es === "entera" ? q.pregunta.cambiadaMs : q.cambiadaMs;
      vistos.add(id);
      vio(cambiadaMs);
      try {
        if (q.es === "entera") {
          await prestar(o.repartidor, async (t) => { await recibirDeGuia(t, o.firmar, o.pais, q.pregunta); });
          enteras += 1;
        } else {
          livianas += 1;
          copiadas ??= await prestar(o.repartidor, async (t) => await copiasEnCirculacion(t, o.pais));
          const tenia = copiadas.get(id);
          // Con el mismo número o más, no hay nada que hacer. Si no está a la vista, la base
          // dice por qué: false si nunca se copió (tiene que viajar entera), true si se quitó.
          if (tenia === undefined || q.tambien > tenia) {
            const hizo = await prestar(o.repartidor, async (t) => await tambienDeGuia(t, o.firmar, o.pais, id, cambiadaMs, q.tambien));
            // false: nunca se copió, o lo copiado es más viejo que esta marca (el corte
            // estaba mal). Viaja entera la vez siguiente y, mientras, lo viejo no se ve.
            if (!hizo) await noEntro(id, cambiadaMs, true);
          }
        }
      } catch (error) {
        o.anotar(error);
        // Un texto nuevo que la comunidad no acepta (CV312, CV327) lo publica el sitio
        // porque sus reglas son otras: se arregla allá, y eso mueve su marca, así que
        // no hace falta bajar el corte. Lo demás se arregla de este lado.
        await noEntro(id, cambiadaMs, !(q.es === "entera" && NO_SE_ACEPTA.has(codigoDe(error))));
      }
    }
    if (leida.pagina.siguiente === null) break;
    despues = leida.pagina.siguiente;
  }

  // La lista entera, sin falla del sitio: ahora sí, lo que ya no publica sale.
  if (vistos.size > 0) {
    try {
      const enCirculacion = await prestar(o.repartidor, async (t) => await copiasEnCirculacion(t, o.pais));
      const faltan = [...enCirculacion.keys()].filter((id) => !vistos.has(id) && ID.test(id));
      if (faltan.length > LIMITES_DE_LA_COPIA.salidasComoMuchoPorVuelta) {
        o.anotar(new ListaSinForma(`La lista del sitio deja afuera ${String(faltan.length)} preguntas copiadas: más que el tope de una vuelta. No se quitó ninguna; revise la base del sitio de la configuración.`));
        faltan.length = 0;
      }
      for (const id of faltan) {
        try {
          await prestar(o.repartidor, async (t) => { await quitarDeGuia(t, o.firmar, o.pais, id); });
          quitadas += 1;
        } catch (error) {
          o.anotar(error);
        }
      }
    } catch (error) {
      o.anotar(error);
    }
  }

  let cortePuesto = false;
  try {
    cortePuesto = await prestar(o.repartidor, async (t) => await terminarLaCopia(t, o.firmar, o.pais, toma.tomadaMs, vistaMs, fallidaMs));
  } catch (error) {
    o.anotar(error);
  }
  return { estado: "terminada", enteras, livianas, fallidas, apartadas, quitadas, cortePuesto };

  function cortada(motivo: Motivo): ResultadoDeLaCopia {
    return { estado: "cortada", motivo };
  }

  async function pedirPagina(despuesDe: string | null): Promise<unknown> {
    const { ok, estado, bytes } = await esperarRespuestaDe(SITIO, async () => {
      const respuesta = await pedir(new Request(`${o.sitio.direccion}${FUNCION_DEL_SITIO}`, {
        method: "POST",
        headers: { apikey: o.sitio.clavePublica, accept: TIPO_JSON, "content-type": TIPO_JSON },
        body: JSON.stringify({ p_despues: despuesDe, p_cambiadas_desde: desde }),
        redirect: "error",
        signal: AbortSignal.timeout(LIMITES_DE_LA_COPIA.esperaPorPaginaMs),
      }));
      const leidos = await leerConTope(respuesta, LIMITES_DE_LA_COPIA.largoMaximoDeUnaPagina, "El sitio mandó una página más larga de lo admitido.");
      return { ok: respuesta.ok, estado: respuesta.status, bytes: leidos };
    });
    if (!ok) throw falloDeAfuera(SITIO, estado, `El sitio respondió ${String(estado)} al pedir la lista.`);
    try {
      return JSON.parse(UTF8.decode(bytes)) as unknown;
    } catch {
      throw new ListaSinForma("El sitio no respondió con JSON.");
    }
  }
}
