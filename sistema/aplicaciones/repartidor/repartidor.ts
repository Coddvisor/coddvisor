/**
 * El repartidor: el Worker de Cloudflare que atiende app.coddvisor.com y, si su
 * variable está puesta, comunidad.coddvisor.com (donde-corre-el-sistema.md,
 * decisión 1, y comunidad-etapa-2.md, sección 1). No consulta la base ni guarda
 * nada de nadie en particular: reparte, el freno cuenta pedidos por IP durante un
 * minuto, y en la comunidad guarda hasta 60 segundos las páginas que son iguales
 * para todos.
 *
 * - Atiende el panel solo en su dirección (VARIABLES.panel) y la comunidad solo
 *   en la suya. A cualquier otra dirección le responde que no existe (404), sin
 *   tocar nada: un dominio conectado sin su variable no sirve la raíz ni /api
 *   del panel con otro nombre. (Las carpetas de archivos fijos no pasan por
 *   aquí: en la comunidad las aísla _headers, que conoce solo su dirección.)
 * - Las páginas de la oficina las sirve Cloudflare desde sus archivos fijos,
 *   sin correr este código (run_worker_first deja fuera sus carpetas). Sus
 *   encabezados de seguridad van en el archivo _headers, que se arma con
 *   SEGURIDAD_DE_LAS_PAGINAS. Si alguna vez una página llega hasta aquí, se
 *   sirve igual y con los mismos encabezados. La raíz lleva a la página de
 *   espera (PORTADA_DEL_PANEL), mientras se prepara la nueva entrada.
 * - /api/* del panel ya no va a la función: desde el 11-dic-2026, que se
 *   retiró la entrada vieja, responde 410 «no_disponible» sin llamar a nadie
 *   ni pasar por el freno, y a una navegación (la vuelta de Google), la lleva a
 *   la página de espera (API_RETIRADA). Las páginas y las respuestas llevan
 *   strict-transport-security.
 * - Con la web nueva encendida (VARIABLES.gestion y VARIABLES.regionDeGestion,
 *   las dos), el panel es la web: /api va a la función «gestion» con su propio
 *   secreto, la espera lleva a la entrada y toda otra página recibe el index.html
 *   de la web (repartirLaWeb). Sin las dos, lo de arriba, como hasta hoy.
 *
 * - La dirección de la comunidad (comunidad.coddvisor.com, si su variable está
 *   puesta): sus archivos fijos salen de Cloudflare; lo demás va a la función
 *   «servicio» de Supabase con PREFIJO_DE_LA_COMUNIDAD delante, con la región
 *   (x-region), el secreto compartido (x-coddvisor-repartidor) y la IP de la
 *   persona (x-coddvisor-ip). La función no puede leer la IP de
 *   cf-connecting-ip: en un pedido de un Worker a otro sitio de Cloudflare, ahí
 *   llega la del Worker
 *   (developers.cloudflare.com/fundamentals/reference/http-headers/). Antes,
 *   un freno por IP (por red /64 con IPv6), el ancho (y la búsqueda, además,
 *   el suyo); si el freno mismo falla, nunca la página de error de Cloudflare.
 *   Con su política de seguridad y solo con cifrado. De la consulta pasa solo lo que lee cada página
 *   (PARAMETROS_DE_LA_COMUNIDAD). Lo que responde la función sale con el tipo
 *   que ella dice (ENCABEZADOS.tipo): Supabase cambia el de las páginas. Sale
 *   sin lo que agrega Supabase (ENCABEZADOS_DE_SUPABASE), y así se guarda; a
 *   quien la pregunta, el Worker le dice con lo suyo en qué región corrió la
 *   función (ENCABEZADOS.preguntarRegion). Lo que
 *   marca como igual para todos (s-maxage, sin private ni no-store) se guarda
 *   hasta 60 segundos en el centro de datos, después de responder, y nunca para
 *   quien trae una cookie de Coddvisor; un HEAD también sale de ahí, y si no
 *   estaba guardado se le pide a la función como GET (Supabase no atiende HEAD),
 *   se guarda igual que un GET y sale sin cuerpo. Si un freno corta, la función
 *   no responde o en su lugar responde Supabase con su propia falla
 *   (PRIMER_ESTADO_DE_FALLA o más, sin el tipo del servicio), quien lee ve un
 *   aviso fijo (AVISOS_DE_LA_COMUNIDAD), no un JSON. A un método que la
 *   comunidad no atiende (METODOS_DE_LA_COMUNIDAD, los mismos del servicio), el
 *   Worker le responde lo mismo que el servicio, 405 con el aviso «no existe»,
 *   antes de lo guardado y del freno: sin leer su cuerpo ni llamar a la función.
 *
 * - El reloj (un Cron Trigger, solo con la comunidad): cada 15 minutos le pide a
 *   la función, por POST, la copia de las preguntas de las guías
 *   (CAMINO_DE_LA_COPIA), con la región, el secreto, SIN_IP y ENCABEZADOS.reloj.
 *   Desde afuera, ese camino responde que no existe sin llamar a la función, y el
 *   encabezado del reloj se descarta de todo pedido.
 *
 * - Talento (talento.coddvisor.com, R9 decisión 17): el mismo código, en un Worker
 *   aparte. Con las cuatro variables de Talento (VARIABLES.talento y las que le
 *   siguen), el Worker es de Talento y no del panel: atiende solo la dirección que
 *   dice su variable (ninguna está escrita aquí; cualquier otra no existe), manda
 *   /api a la función «talento» con su región, su secreto y la IP de la persona, y
 *   sirve lo demás de los archivos fijos de la web. Todo lleva noindex hasta abrir
 *   (SIN_BUSCADORES_HASTA_ABRIR). Sin variables de Talento, nada de esto cambia el
 *   panel; con las de los dos, no se atiende nada y lo dice (leerEntornoDeTalento).
 *
 * Si falta algo de su configuración, no reenvía nada (503 «interno») y anota
 * qué falta, sin escribir ningún valor. Así un despliegue a medias no deja la
 * función sin el secreto ni manda pedidos a otra región. Un secreto con algo
 * que no es una letra visible de ASCII cuenta como uno que falta
 * (faltaDelSecreto). La dirección de la comunidad es opcional: mal escrita, o
 * igual a la del panel, la comunidad no se atiende y el panel sigue, como hace el
 * servicio con sus variables de la comunidad (comunidad-etapa-2.md, sección 22).
 *
 * Es código portátil (PO-01): solo Request, Response, Headers y fetch. Lo
 * propio de Cloudflare son las piezas de `env` que se describen abajo, la caché
 * del centro de datos (Guardado) y el contexto del pedido (ContextoDelWorker),
 * que llegan como opciones.
 */
import {
  API_RETIRADA, ARCHIVO_CON_HUELLA, ARCHIVOS_DE_LA_COMUNIDAD, CABECERA_DE_UN_AVISO, MARCAS_DE_LA_CABECERA, PAGINAS_RETIRADAS, AVISOS_DE_LA_COMUNIDAD, CAMINO_DE_BUSCAR, CAMINO_DE_ENTRAR, CAMINO_DE_LA_COPIA, CAMINO_DEL_ICONO, CARPETA_DE_LA_WEB, RELOJ_DE_LA_COPIA, ENCABEZADOS,
  ENCABEZADOS_DE_LAS_CACHES, ENCABEZADOS_DE_SUPABASE, ENTRADA_DE_LA_WEB, ERRORES, ERRORES_DE_LA_WEB, ERRORES_DE_TALENTO, ESTADO_HACIA_LA_PORTADA, HACIA_LA_ENTRADA, OFICINA_FUERA_DE_SU_DIRECCION, PARAMETRO_DE_LA_REGION, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD, NO_SE_REENVIAN,
  PARAMETROS_DE_LA_COMUNIDAD, PARTES_DE_LA_RED_IPV6,
  PORTADA_DEL_PANEL, PREFIJO_DE_LA_API, PREFIJO_DE_LA_COMUNIDAD, PREFIJO_DE_LAS_COOKIES, PRIMER_ESTADO_DE_FALLA, PROTOCOLO_DE_LA_API, REGION_DE_SUPABASE, SALIO_DE_LO_GUARDADO, SEGURIDAD_DE_LA_COMUNIDAD,
  GUARDAR_CON_HUELLA, SEGURIDAD_DE_LAS_PAGINAS, SIN_BUSCADORES_HASTA_ABRIR, SIN_GUARDAR_EN_EL_CAMINO, SIN_IP, SOLO_CON_CIFRADO, TIPO_DEL_PROBLEMA, TIPOS_DE_LA_COMUNIDAD, VARIABLES,
} from "./configuracion.ts";

/** Los archivos fijos del Worker (Workers static assets, el enlace ASSETS). */
export interface ArchivosFijos {
  fetch(pedido: Request): Promise<Response>;
}

/** Un enlace de límite de velocidad de Workers (rate limiting binding). */
export interface Freno {
  limit(opciones: { readonly key: string }): Promise<{ readonly success: boolean }>;
}

/** Donde se guardan las páginas iguales para todos: la caché del centro de datos (Cache API, caches.default). */
export interface Guardado {
  match(pedido: Request): Promise<Response | undefined>;
  put(pedido: Request, respuesta: Response): Promise<void>;
}

/**
 * Lo que Cloudflare le da al Worker con cada pedido (ExecutionContext): con
 * waitUntil, lo que sigue después de responder termina sin que la persona lo
 * espere (developers.cloudflare.com/workers/runtime-apis/context/).
 */
export interface ContextoDelWorker {
  waitUntil(tarea: Promise<unknown>): void;
}

/** Lo que Cloudflare le entrega al Worker. Todo se revisa antes de usarlo. */
export type EntornoDelRepartidor = Readonly<Record<string, unknown>>;

/** Lo que el repartidor necesita, ya revisado. */
export interface Configuracion {
  readonly paginas: ArchivosFijos;
  readonly frenoDeLaApi: Freno;
  readonly frenoDeBuscar: Freno;
  readonly funcion: URL;
  readonly region: string;
  readonly secreto: string;
  /** El nombre de la dirección del panel: el Worker atiende el panel solo ahí. */
  readonly panel: string;
  /** El nombre de la dirección de la comunidad, o null si este Worker no la atiende. */
  readonly comunidad: string | null;
  /** La función «gestion» de la web nueva, o null si el interruptor está apagado (VARIABLES.gestion). */
  readonly gestion: Gestion | null;
}

/** Adónde va /api del panel con la web nueva encendida: la función «gestion», su región y su propio secreto. */
export interface Gestion {
  readonly funcion: URL;
  readonly region: string;
  /** null si falta, es corto o lleva algo que no es una letra visible de ASCII: entonces /api del panel responde que no se pudo, y las páginas de la web siguen. */
  readonly secreto: string | null;
}

/**
 * La lectura del entorno: lo que sirve, o lo que falta. Los avisos dicen por qué
 * no se atiende la comunidad aunque su variable esté puesta: se anotan cuando
 * llega un pedido a una dirección que no se atiende.
 */
export type LecturaDelEntorno =
  | {
    readonly ok: true; readonly valor: Configuracion; readonly avisos: readonly string[];
    /** Por qué la web nueva sigue apagada aunque una de sus variables esté puesta: se anotan cuando llega un pedido a /api del panel. */
    readonly avisosDeLaWeb: readonly string[];
  }
  | { readonly ok: false; readonly faltas: readonly string[] };

const tieneFetch = (valor: unknown): valor is ArchivosFijos =>
  typeof valor === "object" && valor !== null && typeof (valor as { fetch?: unknown }).fetch === "function";
const tieneLimit = (valor: unknown): valor is Freno =>
  typeof valor === "object" && valor !== null && typeof (valor as { limit?: unknown }).limit === "function";
const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");
const REGION = /^[a-z]{2}-[a-z]+-[0-9]$/;
// Un nombre de dirección, en minúsculas y con al menos un punto (comunidad.coddvisor.com).
const NOMBRE_DE_DIRECCION = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
// Un secreto viaja en un encabezado (ENCABEZADOS.secreto): solo letras visibles de
// ASCII, sin espacios, las mismas que pide para el suyo la función del motor
// (REPARTIDOR_SECRETO, en aplicaciones/servidor/src/entorno.ts). Con un salto de
// línea, un retorno de carro o un carácter nulo adentro, armar los encabezados
// para la función lanzaba un TypeError en cada pedido (en Node, también con una
// letra que no cabe en un byte). Con otras letras el encabezado sale, pero
// ninguna función lo reconocería, y por una que no es de ASCII Cloudflare puede
// escribir el valor entero en un aviso (maybeWarnIfBadHeaderString, en workerd).
// Pasan los que genera el despliegue (32 bytes al azar en base64url) y, desde el
// largo mínimo, todos los que acepta la función del servicio (base64, base64url o
// hex).
const LETRAS_DEL_SECRETO = /^[!-~]+$/;

/** Si un texto es el nombre de una dirección, como lo pide la variable de la comunidad. */
export const esNombreDeDireccion = (texto: string): boolean => NOMBRE_DE_DIRECCION.test(texto);

/**
 * Por qué no sirve el secreto de una variable, ya sin los espacios de los
 * extremos, o null si sirve. Lo que devuelve va al registro: nombra la variable,
 * nunca su valor.
 */
function faltaDelSecreto(variable: string, secreto: string): string | null {
  if (secreto.length < LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto) return `${variable}: falta, o tiene menos de ${String(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto)} caracteres`;
  if (!LETRAS_DEL_SECRETO.test(secreto)) return `${variable}: lleva algo que no es una letra visible de ASCII, como un salto de línea, un espacio o una letra con tilde`;
  return null;
}

/** Revisa el entorno. Las faltas nombran la variable, nunca su valor. */
export function leerEntorno(env: EntornoDelRepartidor): LecturaDelEntorno {
  const faltas: string[] = [];
  const paginas = env[VARIABLES.paginas];
  const frenoDeLaApi = env[VARIABLES.frenoDeLaApi];
  const frenoDeBuscar = env[VARIABLES.frenoDeBuscar];
  if (!tieneFetch(paginas)) faltas.push(`${VARIABLES.paginas}: faltan los archivos fijos de las páginas`);
  if (!tieneLimit(frenoDeLaApi)) faltas.push(`${VARIABLES.frenoDeLaApi}: falta el freno de /api`);
  if (!tieneLimit(frenoDeBuscar)) faltas.push(`${VARIABLES.frenoDeBuscar}: falta el freno de buscar en la comunidad`);

  const funcion = direccionHttps(texto(env[VARIABLES.funcion]));
  if (funcion === null) faltas.push(`${VARIABLES.funcion}: falta, o no es una dirección https sin consulta`);

  const region = texto(env[VARIABLES.region]);
  if (!REGION.test(region)) faltas.push(`${VARIABLES.region}: falta, o no tiene la forma de una región (sa-east-1)`);

  const secreto = texto(env[VARIABLES.secreto]);
  const sinSecreto = faltaDelSecreto(VARIABLES.secreto, secreto);
  if (sinSecreto !== null) faltas.push(sinSecreto);

  const panel = texto(env[VARIABLES.panel]);
  if (!NOMBRE_DE_DIRECCION.test(panel)) faltas.push(`${VARIABLES.panel}: falta, o no es el nombre de una dirección (app.ejemplo.test)`);

  // La comunidad es opcional. Mal escrita, o igual a la del panel, no se
  // atiende y el panel sigue: lo mismo hace el servicio con las suyas.
  const escrita = texto(env[VARIABLES.comunidad]);
  const avisos: string[] = [];
  if (escrita !== "" && !NOMBRE_DE_DIRECCION.test(escrita)) avisos.push(`${VARIABLES.comunidad}: no es el nombre de una dirección (comunidad.ejemplo.test), y la comunidad no se atiende`);
  else if (escrita !== "" && escrita === panel) avisos.push(`${VARIABLES.comunidad}: es la misma dirección de ${VARIABLES.panel}, y la comunidad no se atiende`);
  const comunidad = escrita === "" || avisos.length > 0 ? null : escrita;

  const { gestion, avisosDeLaWeb } = leerGestion(env);

  if (faltas.length > 0 || funcion === null || !tieneFetch(paginas) || !tieneLimit(frenoDeLaApi) || !tieneLimit(frenoDeBuscar)) {
    return { ok: false, faltas };
  }
  return { ok: true, valor: { paginas, frenoDeLaApi, frenoDeBuscar, funcion, region, secreto, panel, comunidad, gestion }, avisos, avisosDeLaWeb };
}

/** Lo que el Worker de Talento necesita, ya revisado. */
export interface ConfiguracionDeTalento {
  readonly paginas: ArchivosFijos;
  readonly frenoDeLaApi: Freno;
  /** El de empezar a entrar (R32), que cuenta aparte del de /api. */
  readonly frenoDeEntrar: Freno;
  /** El nombre de la dirección que atiende (talento.coddvisor.com): ninguna otra existe. */
  readonly direccion: string;
  readonly funcion: URL;
  readonly region: string;
  readonly secreto: string;
}

/** La lectura del entorno de Talento: lo que sirve, o lo que falta (solo nombres de variables). */
export type LecturaDeTalento =
  | { readonly ok: true; readonly valor: ConfiguracionDeTalento }
  | { readonly ok: false; readonly faltas: readonly string[] };

const VARIABLES_DE_TALENTO = [VARIABLES.talento, VARIABLES.funcionDeTalento, VARIABLES.regionDeTalento, VARIABLES.secretoDeTalento] as const;
/** Lo que es solo del panel y su servicio: un Worker de Talento no lo trae. */
const VARIABLES_DEL_PANEL = [
  VARIABLES.funcion, VARIABLES.region, VARIABLES.secreto, VARIABLES.panel, VARIABLES.comunidad, VARIABLES.frenoDeBuscar,
  VARIABLES.gestion, VARIABLES.regionDeGestion, VARIABLES.secretoDeGestion,
] as const;

// Un enlace (el freno de la búsqueda) no es un texto: está puesto si existe. Un
// valor que no es texto también cuenta como puesto, para que una variable mal
// puesta no deje al Worker volver al modo del panel en silencio.
const estaPuesta = (env: EntornoDelRepartidor, nombre: string): boolean => {
  const valor = env[nombre];
  if (valor === undefined || valor === null) return false;
  return typeof valor === "string" ? texto(valor) !== "" : true;
};

/**
 * Revisa el entorno de un Worker de Talento. Es de Talento cuando trae alguna de
 * sus cuatro variables: entonces devuelve su lectura, y si falta algo, qué falta
 * (nunca su valor). Sin ninguna, null: es el Worker del panel. Con las de Talento
 * y alguna del panel, no se atiende nada: serían dos productos con las llaves
 * mezcladas en un solo Worker (decisión 3 del plan de R9).
 */
export function leerEntornoDeTalento(env: EntornoDelRepartidor): LecturaDeTalento | null {
  if (!VARIABLES_DE_TALENTO.some((nombre) => estaPuesta(env, nombre))) return null;
  const faltas: string[] = [];
  const paginas = env[VARIABLES.paginas];
  const frenoDeLaApi = env[VARIABLES.frenoDeLaApi];
  const frenoDeEntrar = env[VARIABLES.frenoDeEntrar];
  if (!tieneFetch(paginas)) faltas.push(`${VARIABLES.paginas}: faltan los archivos fijos de la web`);
  if (!tieneLimit(frenoDeLaApi)) faltas.push(`${VARIABLES.frenoDeLaApi}: falta el freno de /api`);
  if (!tieneLimit(frenoDeEntrar)) faltas.push(`${VARIABLES.frenoDeEntrar}: falta el freno de empezar a entrar`);

  const direccion = texto(env[VARIABLES.talento]);
  if (!NOMBRE_DE_DIRECCION.test(direccion)) faltas.push(`${VARIABLES.talento}: falta, o no es el nombre de una dirección (talento.ejemplo.test)`);
  const funcion = direccionHttps(texto(env[VARIABLES.funcionDeTalento]));
  if (funcion === null) faltas.push(`${VARIABLES.funcionDeTalento}: falta, o no es una dirección https sin consulta`);
  const region = texto(env[VARIABLES.regionDeTalento]);
  if (!REGION.test(region)) faltas.push(`${VARIABLES.regionDeTalento}: falta, o no tiene la forma de una región (sa-east-1)`);
  const secreto = texto(env[VARIABLES.secretoDeTalento]);
  const sinSecreto = faltaDelSecreto(VARIABLES.secretoDeTalento, secreto);
  if (sinSecreto !== null) faltas.push(sinSecreto);
  const delPanel = VARIABLES_DEL_PANEL.filter((nombre) => estaPuesta(env, nombre));
  if (delPanel.length > 0) {
    faltas.push(`${VARIABLES.talento}: este Worker es de Talento y también trae variables del panel (${delPanel.join(", ")}): un Worker es de uno o del otro`);
  }

  if (faltas.length > 0 || funcion === null || !tieneFetch(paginas) || !tieneLimit(frenoDeLaApi) || !tieneLimit(frenoDeEntrar)) return { ok: false, faltas };
  return { ok: true, valor: { paginas, frenoDeLaApi, frenoDeEntrar, direccion, funcion, region, secreto } };
}

/** Una dirección https sin consulta, fragmento ni usuario, o null. */
function direccionHttps(escrita: string): URL | null {
  let url: URL;
  try {
    url = new URL(escrita);
  } catch {
    return null;
  }
  return url.protocol === "https:" && url.search === "" && url.hash === "" && url.username === "" && url.password === "" ? url : null;
}

/**
 * El interruptor de la web nueva: las dos variables, o ninguna. Con una sola, o
 * mal escritas, la web sigue apagada y el panel responde como hoy, con el aviso
 * de por qué: el armado ya se niega a eso (herramientas/repartidor/despliegue.ts),
 * así que solo pasa si alguien las cambió a mano en Cloudflare. Los avisos
 * nombran la variable, nunca su valor.
 */
function leerGestion(env: EntornoDelRepartidor): { readonly gestion: Gestion | null; readonly avisosDeLaWeb: readonly string[] } {
  const direccion = texto(env[VARIABLES.gestion]);
  const region = texto(env[VARIABLES.regionDeGestion]);
  if (direccion === "" && region === "") return { gestion: null, avisosDeLaWeb: [] };
  const avisos: string[] = [];
  if (direccion === "") avisos.push(`${VARIABLES.gestion}: falta, y ${VARIABLES.regionDeGestion} sola no enciende la web nueva`);
  if (region === "") avisos.push(`${VARIABLES.regionDeGestion}: falta, y ${VARIABLES.gestion} sola no enciende la web nueva`);
  const funcion = direccion === "" ? null : direccionHttps(direccion);
  if (direccion !== "" && funcion === null) avisos.push(`${VARIABLES.gestion}: no es una dirección https sin consulta, y la web nueva sigue apagada`);
  if (region !== "" && !REGION.test(region)) avisos.push(`${VARIABLES.regionDeGestion}: no tiene la forma de una región (sa-east-1), y la web nueva sigue apagada`);
  if (avisos.length > 0 || funcion === null) return { gestion: null, avisosDeLaWeb: avisos };
  const secreto = texto(env[VARIABLES.secretoDeGestion]);
  return { gestion: { funcion, region, secreto: faltaDelSecreto(VARIABLES.secretoDeGestion, secreto) === null ? secreto : null }, avisosDeLaWeb: [] };
}

const SIN_GUARDAR = { "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };

function fallo(estado: number, error: string, extra: Readonly<Record<string, string>> = {}): Response {
  return new Response(JSON.stringify({ error }), { status: estado, headers: { ...SIN_GUARDAR, ...extra } });
}

const esDeLaApi = (camino: string): boolean => camino.startsWith(PREFIJO_DE_LA_API);
const ipDe = (pedido: Request): string => pedido.headers.get(ENCABEZADOS.ipDeCloudflare)?.trim() || SIN_IP;

const PARTE_IPV6 = /^[0-9a-f]{1,4}$/;
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const PARTES_IPV6 = 8;

/** Los cuatro números de una IPv4, o null si no lo es. */
function partesIpv4(texto: string): number[] | null {
  const m = IPV4.exec(texto);
  if (m === null) return null;
  const numeros = m.slice(1).map(Number);
  return numeros.every((n) => n <= 255) ? numeros : null;
}

/** Las ocho partes de una IPv6 (con «::» o con una IPv4 al final), o null si no lo es. */
function partesIpv6(texto: string): number[] | null {
  let ip = texto;
  const ultimo = ip.lastIndexOf(":");
  const cola = ip.slice(ultimo + 1);
  if (cola.includes(".")) {
    const v4 = partesIpv4(cola);
    if (v4 === null) return null;
    const [a = 0, b = 0, c = 0, d = 0] = v4;
    ip = `${ip.slice(0, ultimo + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const mitades = ip.split("::");
  if (mitades.length > 2) return null;
  const partir = (s: string | undefined): string[] => (s === undefined || s === "" ? [] : s.split(":"));
  const cabeza = partir(mitades[0]);
  const resto = partir(mitades[1]);
  const faltan = PARTES_IPV6 - cabeza.length - resto.length;
  if (mitades.length === 1 ? faltan !== 0 : faltan < 1) return null;
  const partes = [...cabeza, ...Array.from({ length: mitades.length === 1 ? 0 : faltan }, () => "0"), ...resto];
  if (!partes.every((p) => PARTE_IPV6.test(p))) return null;
  return partes.map((p) => Number.parseInt(p, 16));
}

/**
 * La clave con que el freno cuenta a quien pide: la IPv4 entera, o la red /64
 * de una IPv6 (PARTES_DE_LA_RED_IPV6). Una IPv4 escrita como IPv6
 * (::ffff:192.0.2.1) cuenta como la IPv4. Lo que no se entiende se cuenta tal
 * cual. A la función siempre le llega la IP entera, no esta clave.
 */
export function claveDelFreno(ip: string): string {
  const limpia = ip.trim().toLowerCase();
  if (!limpia.includes(":")) return limpia;
  const partes = partesIpv6(limpia.split("%")[0] ?? "");
  if (partes === null) return limpia;
  const esIpv4 = partes.slice(0, 5).every((p) => p === 0) && partes[5] === 0xffff;
  if (esIpv4) {
    const [, , , , , , alto = 0, bajo = 0] = partes;
    return [alto >> 8, alto & 0xff, bajo >> 8, bajo & 0xff].join(".");
  }
  return `${partes.slice(0, PARTES_DE_LA_RED_IPV6).map((p) => p.toString(16).padStart(4, "0")).join(":")}::/${String(PARTES_DE_LA_RED_IPV6 * 16)}`;
}

/** La dirección de la función para un camino: la de la función, más el prefijo (si hay), el camino y la consulta. */
export function direccionEnLaFuncion(funcion: URL, pedida: URL, prefijo = ""): URL {
  const destino = new URL(funcion.href);
  destino.pathname = `${destino.pathname.replace(/\/+$/, "")}${prefijo}${pedida.pathname}`;
  destino.search = pedida.search;
  return destino;
}

/** Una página fija, con los mismos encabezados de seguridad que pone _headers. */
async function servirPagina(pedido: Request, paginas: ArchivosFijos): Promise<Response> {
  return conSeguridad(await paginas.fetch(pedido));
}

/** Una respuesta de los archivos fijos con los encabezados de seguridad de las páginas (los mismos de _headers). */
function conSeguridad(original: Response): Response {
  const respuesta = new Response(original.body, original);
  for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LAS_PAGINAS, ...SOLO_CON_CIFRADO })) respuesta.headers.set(nombre, valor);
  return respuesta;
}

/**
 * El cuerpo del pedido, con el tope que se le pase: cada camino dice el suyo.
 * null si pasa del tope. Se lee por trozos y se corta apenas pasa: un largo
 * declarado falso o un cuerpo sin largo no llenan la memoria del Worker. Cada
 * trozo se copia apenas llega a un solo búfer, que crece al doble hasta el
 * tope: lo que se retiene depende de los bytes que llegaron, no de cuántos
 * trozos. Guardar cada trozo por separado, con trozos de un byte, ocupaba unas
 * 200 veces el cuerpo (revisión de seguridad del 22-dic-2026). El búfer no se
 * reserva por el largo declarado: quien pide podría declarar el tope y no
 * mandar nada.
 */
async function cuerpoConTope(pedido: Request, tope: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const declarado = Number(pedido.headers.get("content-length") ?? "0");
  if (Number.isFinite(declarado) && declarado > tope) return null;
  if (pedido.body === null) return new Uint8Array(0);
  const lector = pedido.body.getReader();
  let cuerpo = new Uint8Array(0);
  let largo = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    const hasta = largo + value.byteLength;
    if (hasta > tope) {
      await lector.cancel();
      return null;
    }
    if (hasta > cuerpo.byteLength) {
      const mayor = new Uint8Array(Math.min(tope, Math.max(hasta, 2 * cuerpo.byteLength)));
      mayor.set(cuerpo.subarray(0, largo));
      cuerpo = mayor;
    }
    cuerpo.set(value, largo);
    largo = hasta;
  }
  return cuerpo.subarray(0, largo);
}

/** Pregunta a un freno sin dejar que su falla tumbe al Worker: null si el freno falló. */
async function pasaElFreno(freno: Freno, clave: string, nombre: string, anotar: (mensaje: string) => void): Promise<boolean | null> {
  try {
    return (await freno.limit({ key: clave })).success;
  } catch (error) {
    anotar(`El freno ${nombre} no respondió: ${error instanceof Error ? error.name : "error"}`);
    return null;
  }
}

/** Los encabezados del pedido, sin los del contrato que mande la persona, y con los del contrato puestos por el repartidor. */
function encabezadosParaLaFuncion(pedido: Request, destino: Destino, ip: string): Headers {
  const encabezados = new Headers(pedido.headers);
  for (const nombre of NO_SE_REENVIAN) encabezados.delete(nombre);
  encabezados.set(ENCABEZADOS.region, destino.region);
  encabezados.set(ENCABEZADOS.secreto, destino.secreto);
  encabezados.set(ENCABEZADOS.ip, ip);
  return encabezados;
}

/** Adónde se reenvía: la función, su región y el secreto que ella exige (el servicio o gestion, cada una con el suyo). */
type Destino = Pick<Configuracion, "funcion" | "region" | "secreto">;

/**
 * Lo que se le manda a la función: el mismo pedido, con lo del contrato puesto
 * por el repartidor y el cuerpo ya leído (null, sin cuerpo). `pedida` es la
 * dirección que se reenvía (en la comunidad, la que dejó solo lo que cambia la
 * página), y `metodo` el método con que se pide (en la comunidad, un HEAD se
 * pide como GET).
 */
function pedidoParaLaFuncion(pedido: Request, configuracion: Destino, ip: string, prefijo: string, pedida: URL, metodo: string, cuerpo: Uint8Array<ArrayBuffer> | null): Request {
  // «manual»: una redirección del servicio (303 a Google, a una página) la sigue el navegador, no el Worker.
  return new Request(direccionEnLaFuncion(configuracion.funcion, pedida, prefijo), {
    method: metodo,
    headers: encabezadosParaLaFuncion(pedido, configuracion, ip),
    redirect: "manual",
    ...(cuerpo === null ? {} : { body: cuerpo }),
  });
}

export interface OpcionesDelRepartidor {
  /**
   * Recibe lo que salió mal, para el registro del Worker, que Cloudflare guarda
   * días (herramientas/repartidor/despliegue.ts, DESPLIEGUE.registro). Nunca lleva
   * un valor secreto ni nada de quien pidió: su IP, sus cookies, la consulta ni el
   * mensaje de un error, que puede traerlos; del error, solo su nombre. Una prueba
   * lo exige (pruebas/comunidad.test.ts, «lo que anota el Worker»).
   */
  readonly anotar?: (mensaje: string) => void;
  /** El fetch con que se llama a la función. En el Worker, el de Cloudflare. */
  readonly pedirALaFuncion?: (pedido: Request) => Promise<Response>;
  /** Donde se guardan las páginas de la comunidad que son iguales para todos. Sin él, no se guarda nada. */
  readonly guardado?: Guardado;
  /**
   * Los métodos que atiende la comunidad. Por omisión, METODOS_DE_LA_COMUNIDAD,
   * los mismos del servicio; el Worker de Cloudflare no pone otros. Las pruebas
   * ponen otros para probar lo que hará el Worker cuando el servicio tenga
   * rutas que escriben: reenviar el cuerpo con su tope.
   */
  readonly metodosDeLaComunidad?: readonly string[];
  /**
   * El contexto del pedido: con él, lo que se guarda se guarda después de
   * responder, como en el ejemplo de la Cache API
   * (developers.cloudflare.com/workers/examples/cache-api/). Sin él, se espera a
   * que termine antes de responder.
   */
  readonly contexto?: ContextoDelWorker;
}

// ---------------------------------------------------------------------------
// La comunidad
// ---------------------------------------------------------------------------

const esArchivoDeLaComunidad = (camino: string): boolean => ARCHIVOS_DE_LA_COMUNIDAD.some((prefijo) => camino.startsWith(prefijo));
const nombreDelError = (error: unknown): string => (error instanceof Error ? error.name : "error");

/** Lo que lee de la consulta la página de un camino (PARAMETROS_DE_LA_COMUNIDAD): nada, si no está en la lista. */
export function parametrosDe(camino: string): readonly string[] {
  return PARAMETROS_DE_LA_COMUNIDAD.find((p) => (p.exacto ? camino === p.camino : camino.startsWith(p.camino)))?.parametros ?? [];
}

/**
 * La dirección de una página de la comunidad con solo lo que la cambia: cada
 * parámetro que lee esa página, una vez (el primero, como lo lee el servicio) y
 * siempre en el mismo orden. Es la que se reenvía y la llave de lo guardado:
 * «?utm_source=…» o «?fbclid=…», o la vista en un hilo, no arman otra página.
 */
export function direccionDeLaComunidad(pedida: URL): URL {
  const normal = new URL(pedida.href);
  normal.search = "";
  for (const nombre of parametrosDe(pedida.pathname)) {
    const valor = pedida.searchParams.get(nombre);
    if (valor !== null) normal.searchParams.set(nombre, valor);
  }
  normal.hash = "";
  return normal;
}

/** El tipo de verdad para el nombre que mandó la función, o undefined si no está en la lista. */
const tipoDe = (nombre: string | null): string | undefined => Object.entries(TIPOS_DE_LA_COMUNIDAD).find(([n]) => n === nombre)?.[1];

/**
 * La respuesta con lo que todo lo de la comunidad lleva: el tipo que dice la
 * función (si lo dice y está en la lista; si no, el que vino), sin el encabezado
 * con que lo dice, sin lo que agrega Supabase ni lo que la función y el Worker se
 * dicen (también en lo guardado, que se guarda y sale por aquí), su política de
 * seguridad y solo con cifrado.
 */
function deLaComunidad(respuesta: Response): Response {
  const copia = new Response(respuesta.body, respuesta);
  const tipo = tipoDe(copia.headers.get(ENCABEZADOS.tipo));
  if (tipo !== undefined) copia.headers.set("content-type", tipo);
  copia.headers.delete(ENCABEZADOS.tipo);
  quitarLoDeSupabase(copia.headers);
  // Lo que la función y el Worker se dicen no sale, ni aunque la función lo repita: como en /api de gestion y de Talento.
  copia.headers.delete(ENCABEZADOS.secreto);
  copia.headers.delete(ENCABEZADOS.ip);
  for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) copia.headers.set(nombre, valor);
  return copia;
}

/**
 * Si el pedido trae una cookie de Coddvisor (de la comunidad o del panel, sin
 * importar mayúsculas): entonces la página puede ser de alguien en particular.
 */
function traeUnaCookieDeCoddvisor(pedido: Request): boolean {
  const prefijo = PREFIJO_DE_LAS_COOKIES.toLowerCase();
  return (pedido.headers.get("cookie") ?? "").split(";").some((c) => c.trim().toLowerCase().startsWith(prefijo));
}

// Lo que el navegador quita alrededor de un nombre o un valor de una cookie: solo
// el espacio y la tabulación (RFC 6265, 5.2). No el trim() de JavaScript, que
// quita también otros espacios, y leería como Domain lo que el navegador no lee.
const ESPACIOS_DE_LA_COOKIE = /^[ \t]+|[ \t]+$/g;

/**
 * El Domain de una cookie (Set-Cookie), como lo lee el navegador (RFC 6265, 5.2):
 * el último que trae, sin el punto del comienzo y en minúsculas. Un Domain vacío
 * no cuenta y deja el anterior (5.2.3). null si no trae ninguno: entonces es solo
 * de la dirección que la pidió.
 */
function dominioDeLaCookie(cookie: string): string | null {
  let dominio: string | null = null;
  for (const parte of cookie.split(";").slice(1)) {
    const igual = parte.indexOf("=");
    const nombre = (igual === -1 ? parte : parte.slice(0, igual)).replace(ESPACIOS_DE_LA_COOKIE, "").toLowerCase();
    if (nombre !== "domain") continue;
    const valor = igual === -1 ? "" : parte.slice(igual + 1).replace(ESPACIOS_DE_LA_COOKIE, "").replace(/^\./, "").toLowerCase();
    if (valor !== "") dominio = valor;
  }
  return dominio;
}

/**
 * Si el navegador rechazaría esta cookie (Set-Cookie) en esta dirección, porque
 * su Domain no es la dirección ni una que la contiene (RFC 6265, 5.3, paso 6).
 * La misma regla la usa «Comprobar» para decir por qué no se guarda una página.
 */
export function esCookieAjena(cookie: string, direccion: string): boolean {
  const dominio = dominioDeLaCookie(cookie);
  const host = direccion.toLowerCase();
  return dominio !== null && host !== dominio && !host.endsWith(`.${dominio}`);
}

/**
 * Quita las cookies (Set-Cookie) que el navegador rechazaría (esCookieAjena). Hoy
 * es la cookie de bots que pone el frente de Cloudflare de Supabase en cada
 * respuesta de la función (__cf_bm, Domain=supabase.co): no es del servicio,
 * ningún navegador la guarda, y con ella el Worker no guardaba ninguna página de
 * la comunidad. Las de Coddvisor (sin Domain, o con el de la dirección) pasan
 * iguales y siguen impidiendo guardar.
 */
function quitarLasCookiesAjenas(encabezados: Headers, direccion: string): void {
  const cookies = encabezados.getSetCookie();
  const propias = cookies.filter((cookie) => !esCookieAjena(cookie, direccion));
  if (propias.length === cookies.length) return;
  encabezados.delete("set-cookie");
  for (const cookie of propias) encabezados.append("set-cookie", cookie);
}

const S_MAXAGE = /(?:^|,)\s*s-maxage=(\d+)/i;

/**
 * La marca de una página que se guarda, y de la que sale de lo guardado: Cloudflare
 * la guarda hasta tantos segundos (s-maxage, nunca más que el tope), y el navegador
 * no la guarda (max-age=0).
 */
const marcaDeLoGuardado = (segundos: number): string =>
  `public, max-age=0, s-maxage=${String(Math.min(segundos, LIMITES_DEL_REPARTIDOR.guardarComoMuchoS))}`;
// Lo que una caché compartida no puede guardar, o no puede servir sin volver a
// preguntarle a la función (no-cache): el Worker no vuelve a preguntar.
const NO_SE_GUARDA = /(?:^|,)\s*(?:private|no-store|no-cache)\b/i;
const SE_PUEDEN_GUARDAR: ReadonlySet<number> = new Set([200, 404, 410]);

/**
 * Por cuántos segundos se puede guardar una respuesta de la función, o 0. Solo
 * lo que ella marca para cachés compartidas (s-maxage), sin cookies que poner
 * (las ajenas ya se quitaron: quitarLasCookiesAjenas),
 * sin private, no-store ni no-cache (la segunda defensa, por si el servicio
 * marca mal una página), y nunca más que el tope.
 */
function segundosParaGuardar(respuesta: Response): number {
  const marcas = respuesta.headers.get("cache-control") ?? "";
  if (!SE_PUEDEN_GUARDAR.has(respuesta.status) || respuesta.headers.has("set-cookie") || NO_SE_GUARDA.test(marcas)) return 0;
  const marca = S_MAXAGE.exec(marcas);
  const segundos = marca === null ? 0 : Number(marca[1]);
  return Math.min(segundos, LIMITES_DEL_REPARTIDOR.guardarComoMuchoS);
}

/** Lo guardado para una llave, o undefined si no está o si lo guardado no responde (entonces va a la función). */
async function buscarLoGuardado(guardado: Guardado, clave: Request, anotar: (mensaje: string) => void): Promise<Response | undefined> {
  try {
    return await guardado.match(clave);
  } catch (error) {
    anotar(`Lo guardado no respondió: ${nombreDelError(error)}`);
    return undefined;
  }
}

/**
 * Lo que sale de lo guardado, marcado (ENCABEZADOS.guardada). A un HEAD, sin el
 * cuerpo: no se lee, y el Worker lo suelta al terminar el pedido (cancelarlo
 * esperaría a la otra copia, si lo guardado es una copia de otra respuesta).
 */
function deLoGuardado(guardada: Response, metodo: string): Response {
  const salida = deLaComunidad(new Response(metodo === "HEAD" ? null : guardada.body, guardada));
  salida.headers.set(ENCABEZADOS.guardada, SALIO_DE_LO_GUARDADO);
  // Medido el 30-nov-2026 en lo que recibe el navegador: lo que sale de lo guardado
  // llega con el «Browser Cache TTL» de la zona en max-age (4 horas), y la primera
  // respuesta, que no pasa por lo guardado, sale como la marcó la función. Se
  // deduce (Cloudflare no lo documenta) que la zona lo pone en lo que devuelve
  // cache.match: entonces aquí se puede reponer, y lo confirma «Comprobar». El
  // navegador recibe siempre max-age=0, como la primera, sin depender de un ajuste
  // de la zona: si guardara la página, lo retirado seguiría a la vista.
  const marca = S_MAXAGE.exec(guardada.headers.get("cache-control") ?? "");
  salida.headers.set("cache-control", marcaDeLoGuardado(marca === null ? LIMITES_DEL_REPARTIDOR.guardarComoMuchoS : Number(marca[1])));
  return salida;
}

/** Guarda una página. Si no se puede, lo anota: la persona ya tiene su respuesta. */
async function guardar(guardado: Guardado, clave: Request, respuesta: Response, anotar: (mensaje: string) => void): Promise<void> {
  try {
    await guardado.put(clave, respuesta);
  } catch (error) {
    anotar(`No se pudo guardar la página: ${nombreDelError(error)}`);
  }
}

/**
 * Lo que ve quien lee cuando el Worker no trae la página de la función (o trae
 * la falla de Supabase en su lugar): el aviso fijo que armó el despliegue
 * (AVISOS_DE_LA_COMUNIDAD), con el estado de lo que pasó, lo que dice cuánto
 * esperar y sin guardar. A un HEAD, sin el cuerpo. Si el aviso no está entre los
 * archivos fijos, lo de siempre en JSON, y lo anota.
 */
async function avisoDeLaComunidad(
  pedido: Request, paginas: ArchivosFijos, aviso: keyof typeof AVISOS_DE_LA_COMUNIDAD, estado: number, error: string,
  anotar: (mensaje: string) => void, extra: Readonly<Record<string, string>> = {},
): Promise<Response> {
  const camino = AVISOS_DE_LA_COMUNIDAD[aviso];
  let archivo: Response | null;
  try {
    archivo = await paginas.fetch(new Request(new URL(camino, pedido.url), { method: "GET" }));
  } catch {
    archivo = null;
  }
  if (archivo === null || archivo.status !== 200) {
    anotar(`El aviso ${camino} no está entre los archivos fijos: la comunidad respondió ${String(estado)} en JSON.`);
    return deLaComunidad(fallo(estado, error, extra));
  }
  return deLaComunidad(new Response(pedido.method === "HEAD" ? null : archivo.body, {
    status: estado,
    headers: { "content-type": TIPOS_DE_LA_COMUNIDAD.html, "cache-control": "no-store", ...extra },
  }));
}

/**
 * Un pedido a la dirección de la comunidad. Sus archivos fijos no suelen llegar
 * aquí (los sirve Cloudflare); si llegan, salen igual de los archivos.
 */
async function repartirLaComunidad(pedido: Request, configuracion: Configuracion, opciones: Required<Pick<OpcionesDelRepartidor, "anotar" | "pedirALaFuncion">> & OpcionesDelRepartidor): Promise<Response> {
  const direccion = new URL(pedido.url);
  const paraLeer = pedido.method === "GET" || pedido.method === "HEAD";
  if (direccion.protocol !== PROTOCOLO_DE_LA_API) {
    // Sin cifrar: a la misma página por https, si es para leer; si no, no sigue.
    if (!paraLeer) return fallo(403, ERRORES.sinCifrar);
    const segura = new URL(direccion.href);
    segura.protocol = PROTOCOLO_DE_LA_API;
    return new Response(null, { status: 301, headers: { location: segura.href, "cache-control": "no-store" } });
  }
  if (esArchivoDeLaComunidad(direccion.pathname)) return deLaComunidad(await configuracion.paginas.fetch(pedido));
  if (direccion.pathname === CAMINO_DEL_ICONO) {
    return deLaComunidad(new Response(null, { status: 404, headers: { "cache-control": `public, max-age=${String(LIMITES_DEL_REPARTIDOR.guardarElIconoS)}` } }));
  }
  // La copia de las guías la pide solo el reloj (pedirLaCopia): desde afuera no existe.
  if (direccion.pathname === CAMINO_DE_LA_COPIA) return deLaComunidad(new Response(null, { status: 404, headers: { "cache-control": "no-store" } }));
  // Lo que la comunidad no atiende, el servicio lo rechaza siempre: el Worker responde
  // lo mismo que él (405, lo que sí atiende y la página «no existe»), sin leer el
  // cuerpo, sin el freno y sin llamar a la función (revisión de seguridad de la #651).
  const metodos = opciones.metodosDeLaComunidad ?? METODOS_DE_LA_COMUNIDAD;
  if (!metodos.includes(pedido.method)) {
    return await avisoDeLaComunidad(pedido, configuracion.paginas, "noExiste", 405, ERRORES.metodo, opciones.anotar, { allow: metodos.join(", ") });
  }

  const normal = direccionDeLaComunidad(direccion);
  // Lo guardado se busca por la dirección sola, con solo lo que cambia la página:
  // sin cookies ni encabezados de nadie. Un HEAD, con la misma llave del GET.
  const clave = new Request(normal.href, { method: "GET" });
  // Un pedido que pide una versión (la publicación en dos pasos) tampoco: las
  // versiones comparten lo guardado, y lo que respondiera la del 0 % mientras se
  // prueba le llegaría a todos.
  const guardado = paraLeer && !traeUnaCookieDeCoddvisor(pedido) && !pedido.headers.has(ENCABEZADOS.pedirVersion) ? opciones.guardado : undefined;
  if (guardado !== undefined) {
    const guardada = await buscarLoGuardado(guardado, clave, opciones.anotar);
    if (guardada !== undefined) return deLoGuardado(guardada, pedido.method);
  }

  const ip = ipDe(pedido);
  const esperar = { "retry-after": String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS) };
  const ancho = await pasaElFreno(configuracion.frenoDeLaApi, claveDelFreno(ip), VARIABLES.frenoDeLaApi, opciones.anotar);
  if (ancho === null) return await avisoDeLaComunidad(pedido, configuracion.paginas, "interno", 503, ERRORES.interno, opciones.anotar);
  if (!ancho) return await avisoDeLaComunidad(pedido, configuracion.paginas, "demasiados", 429, ERRORES.demasiados, opciones.anotar, esperar);
  // La búsqueda que no estaba guardada es lo que más le cuesta a la base: además, su propio freno.
  if (direccion.pathname === CAMINO_DE_BUSCAR) {
    const corto = await pasaElFreno(configuracion.frenoDeBuscar, claveDelFreno(ip), VARIABLES.frenoDeBuscar, opciones.anotar);
    if (corto === null) return await avisoDeLaComunidad(pedido, configuracion.paginas, "interno", 503, ERRORES.interno, opciones.anotar);
    if (!corto) return await avisoDeLaComunidad(pedido, configuracion.paginas, "demasiados", 429, ERRORES.demasiados, opciones.anotar, esperar);
  }

  // Un HEAD se le pide a la función como GET: Supabase dice qué métodos atienden sus
  // funciones y no nombra HEAD (supabase.com/docs/guides/functions/status-codes, el
  // 405, leída el 28-nov-2026). Así la misma página responde igual a un HEAD, esté
  // guardada o no, y lo que trae se guarda como lo de un GET.
  const metodo = pedido.method === "HEAD" ? "GET" : pedido.method;
  // El cuerpo se lee hasta su tope, y solo su lectura se atrapa: si quien pidió
  // cortó el envío a mitad, no tumba al Worker, como en Talento.
  let cuerpo: Uint8Array<ArrayBuffer> | null = null;
  if (metodo !== "GET") {
    try {
      cuerpo = await cuerpoConTope(pedido, LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido);
    } catch (error) {
      opciones.anotar(`El cuerpo de un pedido de la comunidad no se pudo leer: ${nombreDelError(error)}`);
      return deLaComunidad(fallo(400, ERRORES.largo));
    }
    if (cuerpo === null) return deLaComunidad(fallo(413, ERRORES.largo));
  }
  const reenviado = pedidoParaLaFuncion(pedido, configuracion, ip, PREFIJO_DE_LA_COMUNIDAD, normal, metodo, cuerpo);
  let respuesta: Response;
  try {
    respuesta = await opciones.pedirALaFuncion(reenviado);
  } catch (error) {
    opciones.anotar(`La función no respondió: ${nombreDelError(error)}`);
    return await avisoDeLaComunidad(pedido, configuracion.paginas, "interno", 502, ERRORES.interno, opciones.anotar);
  }
  // Una falla del servidor sin el tipo que pone el servicio no la armó él: es la de
  // Supabase (la función no arrancó, o se pasó de su tiempo o de sus recursos). Quien
  // lee ve el aviso con el mismo estado, no ese JSON. La página de falla del propio
  // servicio trae su tipo y pasa como cualquier otra.
  if (respuesta.status >= PRIMER_ESTADO_DE_FALLA && !respuesta.headers.has(ENCABEZADOS.tipo)) {
    opciones.anotar(`La función respondió ${String(respuesta.status)} sin el tipo del servicio: se mostró el aviso ${AVISOS_DE_LA_COMUNIDAD.interno}.`);
    return await avisoDeLaComunidad(pedido, configuracion.paginas, "interno", respuesta.status, ERRORES.interno, opciones.anotar);
  }
  // A quien la pregunta, la región en que corrió la función: se lee antes de quitar
  // lo que agrega Supabase, y se dice con el encabezado del Worker después de
  // guardar, para que lo guardado no la lleve.
  const corrio = pedido.headers.has(ENCABEZADOS.preguntarRegion) ? respuesta.headers.get(REGION_DE_SUPABASE) : null;
  const pagina = deLaComunidad(respuesta);
  quitarLasCookiesAjenas(pagina.headers, direccion.hostname);
  // A un HEAD, la página sin su cuerpo; si se guarda, lo guardado lleva el cuerpo
  // entero, el que trajo la función con GET. A un GET, su copia.
  const esHead = pedido.method === "HEAD";
  const salida = esHead ? new Response(null, pagina) : pagina;
  const segundos = guardado === undefined ? 0 : segundosParaGuardar(pagina);
  if (segundos > 0 && guardado !== undefined) {
    const paraGuardar = esHead ? pagina : pagina.clone();
    paraGuardar.headers.set("cache-control", marcaDeLoGuardado(segundos));
    // Con el contexto del Worker, la persona recibe su página sin esperar a que termine de guardarse.
    if (opciones.contexto === undefined) await guardar(guardado, clave, paraGuardar, opciones.anotar);
    else opciones.contexto.waitUntil(guardar(guardado, clave, paraGuardar, opciones.anotar));
  }
  if (corrio !== null && REGION.test(corrio)) salida.headers.set(ENCABEZADOS.regionEnQueCorrio, corrio);
  return salida;
}

/**
 * El reloj del Worker (un Cron Trigger): le pide a la función la copia de las
 * preguntas de las guías, con lo mismo que un pedido de la comunidad (la región,
 * el secreto y, en lugar de la IP de alguien, SIN_IP). La función decide con la
 * base si le toca: el reloj solo la despierta. Sin la comunidad en su
 * configuración, no hace nada. Nunca lanza: lo que falla va al registro.
 */
export async function pedirLaCopia(env: EntornoDelRepartidor, opciones: Pick<OpcionesDelRepartidor, "anotar" | "pedirALaFuncion"> = {}): Promise<void> {
  const anotar = opciones.anotar ?? ((mensaje: string): void => { console.error(mensaje); });
  const pedirALaFuncion = opciones.pedirALaFuncion ?? ((p: Request): Promise<Response> => fetch(p));
  // El Worker de Talento no tiene comunidad ni reloj: no hay copia que pedir.
  if (leerEntornoDeTalento(env) !== null) return;
  const lectura = leerEntorno(env);
  if (!lectura.ok) {
    anotar(`El repartidor no está bien configurado: no pidió la copia de las guías.\n  - ${lectura.faltas.join("\n  - ")}`);
    return;
  }
  const { comunidad, funcion, region, secreto } = lectura.valor;
  if (comunidad === null) return;
  const pedida = new URL(`${PROTOCOLO_DE_LA_API}//${comunidad}${CAMINO_DE_LA_COPIA}`);
  const pedido = new Request(direccionEnLaFuncion(funcion, pedida, PREFIJO_DE_LA_COMUNIDAD), {
    method: "POST",
    headers: { [ENCABEZADOS.region]: region, [ENCABEZADOS.secreto]: secreto, [ENCABEZADOS.ip]: SIN_IP, [ENCABEZADOS.reloj]: RELOJ_DE_LA_COPIA },
    redirect: "manual",
  });
  try {
    const respuesta = await pedirALaFuncion(pedido);
    if (!respuesta.ok) anotar(`La copia de las guías respondió ${String(respuesta.status)}: se vuelve a pedir en la próxima vuelta del reloj.`);
    await respuesta.body?.cancel();
  } catch (error) {
    anotar(`La función no respondió a la copia de las guías: ${nombreDelError(error)}`);
  }
}

/**
 * Atiende un pedido que llegó al Worker. Si el pedido trae el encabezado que pide
 * una versión (ENCABEZADOS.pedirVersion), la respuesta dice qué versión respondió.
 */
export async function repartir(pedido: Request, env: EntornoDelRepartidor, opciones: OpcionesDelRepartidor = {}): Promise<Response> {
  return conLaVersion(pedido, env, await atender(pedido, env, opciones));
}

/**
 * La respuesta con el número de la versión que la dio (ENCABEZADOS.version), si
 * Cloudflare le dio al Worker sus metadatos y el pedido lo pregunta: o con el
 * encabezado que pide una versión, y pide esta misma (su número entre comillas),
 * o con ENCABEZADOS.preguntarVersion, que no elige ninguna. Así a nadie le dice
 * el número de una versión que no recibe. Lo demás de la respuesta no cambia.
 */
function conLaVersion(pedido: Request, env: EntornoDelRepartidor, respuesta: Response): Response {
  const pedida = pedido.headers.get(ENCABEZADOS.pedirVersion);
  const pregunta = pedido.headers.has(ENCABEZADOS.preguntarVersion);
  if (pedida === null && !pregunta) return respuesta;
  const metadatos = env[VARIABLES.version];
  const id = typeof metadatos === "object" && metadatos !== null ? (metadatos as { readonly id?: unknown }).id : undefined;
  if (typeof id !== "string" || id === "" || (!pregunta && !(pedida ?? "").includes(`"${id}"`))) return respuesta;
  const copia = new Response(respuesta.body, respuesta);
  copia.headers.set(ENCABEZADOS.version, id);
  return copia;
}

async function atender(pedido: Request, env: EntornoDelRepartidor, opciones: OpcionesDelRepartidor): Promise<Response> {
  const anotar = opciones.anotar ?? ((mensaje: string): void => { console.error(mensaje); });
  const pedirALaFuncion = opciones.pedirALaFuncion ?? ((p: Request): Promise<Response> => fetch(p));
  const deTalento = leerEntornoDeTalento(env);
  if (deTalento !== null) return await atenderTalento(pedido, deTalento, { ...opciones, anotar, pedirALaFuncion });
  const lectura = leerEntorno(env);
  if (!lectura.ok) {
    anotar(`El repartidor no está bien configurado:\n  - ${lectura.faltas.join("\n  - ")}`);
    return fallo(503, ERRORES.interno);
  }
  const configuracion = lectura.valor;
  const direccion = new URL(pedido.url);
  // Encendida, la carpeta de la espera corre el Worker en toda dirección (las
  // reglas de Cloudflare miran solo el camino): por la de la comunidad sale como
  // hoy, la página fija aislada, sin la función ni el freno.
  if (configuracion.gestion !== null && configuracion.comunidad !== null && direccion.hostname === configuracion.comunidad && esHaciaLaEntrada(direccion.pathname)) {
    const aislada = conSeguridad(await configuracion.paginas.fetch(pedido));
    for (const [nombre, valor] of Object.entries(OFICINA_FUERA_DE_SU_DIRECCION)) aislada.headers.append(nombre, valor);
    return aislada;
  }
  if (configuracion.comunidad !== null && direccion.hostname === configuracion.comunidad) {
    return await repartirLaComunidad(pedido, configuracion, { ...opciones, anotar, pedirALaFuncion });
  }
  // Ni el panel ni la comunidad: no existe. Un dominio conectado al Worker sin su
  // variable (o con ella mal escrita) no sirve la raíz ni /api del panel con otro nombre.
  if (direccion.hostname !== configuracion.panel) {
    anotar(["Llegó un pedido a una dirección que este Worker no atiende: respondió que no existe.", ...lectura.avisos].join("\n  - "));
    return fallo(404, ERRORES.noExiste);
  }
  // Con el interruptor encendido, el panel es la web nueva (repartirLaWeb).
  if (configuracion.gestion !== null) return await repartirLaWeb(pedido, configuracion, configuracion.gestion, anotar, pedirALaFuncion);
  const camino = direccion.pathname;
  // La raíz del panel lleva a la página de espera. Ya no hay archivo _redirects:
  // no se aplica a lo que responde el Worker, y el Worker corre primero en la raíz.
  // Lo mismo un enlace guardado a una página que se retiró con la entrada vieja.
  const retirada = PAGINAS_RETIRADAS.some((base) => camino === base || camino.startsWith(`${base}/`));
  if (camino === "/" || retirada) return new Response(null, { status: ESTADO_HACIA_LA_PORTADA, headers: { location: PORTADA_DEL_PANEL, "cache-control": "no-store", ...SOLO_CON_CIFRADO } });
  if (!esDeLaApi(camino)) return servirPagina(pedido, configuracion.paginas);
  if (lectura.avisosDeLaWeb.length > 0) anotar(["La web nueva sigue apagada: /api del panel respondió como hoy.", ...lectura.avisosDeLaWeb].join("\n  - "));
  return apiRetirada(pedido);
}

// ---------------------------------------------------------------------------
// Talento (R9, decisión 17)
// ---------------------------------------------------------------------------

/**
 * Un pedido al Worker de Talento: /api va a su función (apiDeUnaFuncion) y toda
 * otra dirección es de la web, que sirve Cloudflare desde sus archivos fijos (una
 * web de una sola página: la página de entrada para toda dirección que no es un
 * archivo). Toda página pasa por este código (el armado pone run_worker_first
 * en verdadero, para que cada respuesta lleve «noindex» y los encabezados de
 * seguridad sin un archivo aparte). Solo la dirección que dice la variable existe.
 */
async function atenderTalento(pedido: Request, lectura: LecturaDeTalento, opciones: Required<Pick<OpcionesDelRepartidor, "anotar" | "pedirALaFuncion">> & OpcionesDelRepartidor): Promise<Response> {
  const { anotar, pedirALaFuncion } = opciones;
  if (!lectura.ok) {
    anotar(`El Worker de Talento no está bien configurado:\n  - ${lectura.faltas.join("\n  - ")}`);
    return fallo(503, ERRORES.interno, SIN_BUSCADORES_HASTA_ABRIR);
  }
  const talento = lectura.valor;
  const direccion = new URL(pedido.url);
  if (direccion.hostname !== talento.direccion) {
    anotar("Llegó un pedido a una dirección que este Worker no atiende: respondió que no existe.");
    return fallo(404, ERRORES.noExiste, SIN_BUSCADORES_HASTA_ABRIR);
  }
  if (esDeLaApi(direccion.pathname)) {
    return await apiDeUnaFuncion(pedido, talento.frenoDeLaApi, {
      nombre: "talento", lugar: "de Talento", variableDelSecreto: VARIABLES.secretoDeTalento,
      funcion: talento.funcion, region: talento.region, secreto: talento.secreto, otroSecreto: null,
      entrada: "/", errores: ERRORES_DE_TALENTO, encabezados: SIN_BUSCADORES_HASTA_ABRIR,
      tope: { largo: LIMITES_DEL_REPARTIDOR.largoMaximoDelPedidoDeTalento, clave: ERRORES_DE_TALENTO.largo },
      otroOrigen: ERRORES_DE_TALENTO.otroOrigen,
      frenoAparte: {
        freno: talento.frenoDeEntrar, nombre: VARIABLES.frenoDeEntrar,
        cuenta: (camino) => camino === CAMINO_DE_ENTRAR || camino.startsWith(`${CAMINO_DE_ENTRAR}/`),
        otroOrigen: ERRORES_DE_TALENTO.otroOrigen,
      },
    }, anotar, pedirALaFuncion);
  }
  const paraLeer = pedido.method === "GET" || pedido.method === "HEAD";
  const referencia = paraLeer ? referenciaDeUnAviso(direccion.pathname) : null;
  if (referencia !== null) return await paginaDeUnAviso(pedido, talento, referencia, opciones);
  const conHuella = paraLeer && ARCHIVO_CON_HUELLA.test(direccion.pathname);
  return archivoDeTalento(direccion.pathname, await talento.paginas.fetch(conHuella ? sinCondiciones(pedido) : pedido));
}

/**
 * Quien guardó un archivo con huella cuando salía con no-cache pregunta por él
 * con su condición. Un 304 le dejaría esa orden (RFC 9111, 3.2): sin la
 * condición recibe el archivo entero una vez, con la orden de guardarlo.
 */
function sinCondiciones(pedido: Request): Request {
  const limpio = new Request(pedido);
  limpio.headers.delete("if-none-match");
  limpio.headers.delete("if-modified-since");
  return limpio;
}

/** Toda respuesta de la web de Talento: con la seguridad de las páginas y sin buscadores. */
function paginaDeTalento(original: Response): Response {
  const pagina = conSeguridad(original);
  for (const [nombre, valor] of Object.entries(SIN_BUSCADORES_HASTA_ABRIR)) pagina.headers.set(nombre, valor);
  return pagina;
}

/**
 * Lo que sale de los archivos fijos. Uno con huella en el nombre, servido entero,
 * se guarda (ARCHIVO_CON_HUELLA). Uno que ya no existe responde la página de
 * entrada con 200: esa nunca, o el navegador se quedaría un año con una página
 * en el lugar del programa.
 */
function archivoDeTalento(camino: string, original: Response): Response {
  const pagina = paginaDeTalento(original);
  const tipo = original.headers.get("content-type") ?? "";
  if (original.status === 200 && tipo !== "" && !tipo.startsWith("text/html") && ARCHIVO_CON_HUELLA.test(camino)) {
    pagina.headers.set("cache-control", GUARDAR_CON_HUELLA);
  }
  return pagina;
}

// ---------------------------------------------------------------------------
// El enlace de un aviso (RF-TAL-31)
// ---------------------------------------------------------------------------

// La dirección de un aviso y la que tenía antes: su identificador.
const CAMINO_DE_UN_AVISO = /^\/aviso\/([^/]+)\/?$/;
const CAMINO_DE_ANTES = /^\/trabajos\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/;
const REFERENCIA_POSIBLE = /^[a-z0-9-]{1,200}$/;
const CODIGO_AL_FINAL = /(?:^|-)([2-9a-hjkmnp-z]{6})$/;

/** Qué aviso pide un camino (su dirección o su identificador de antes), o null si no es la página de uno. */
function referenciaDeUnAviso(camino: string): string | null {
  const enMinusculas = camino.toLowerCase();
  const pedida = CAMINO_DE_UN_AVISO.exec(enMinusculas)?.[1] ?? CAMINO_DE_ANTES.exec(enMinusculas)?.[1];
  return pedida !== undefined && REFERENCIA_POSIBLE.test(pedida) ? pedida : null;
}

interface CabeceraDeUnEnlace {
  readonly visible: boolean;
  readonly camino: string | null;
  readonly cabecera: string;
}

const esUnaCabecera = (valor: unknown): valor is CabeceraDeUnEnlace => {
  const c = valor as Partial<CabeceraDeUnEnlace> | null;
  return typeof c === "object" && c !== null && typeof c.visible === "boolean" && typeof c.cabecera === "string" && (c.camino === null || (typeof c.camino === "string" && c.camino.startsWith("/aviso/")));
};

/**
 * La cabecera de un aviso: lo guardado hace menos de un minuto, o la función, con
 * el freno de /api. null si no se pudo: entonces sale la web como es. Se guarda
 * por el código del aviso, así las palabras cambiadas no vuelven a preguntar.
 */
async function cabeceraDeUnAviso(pedido: Request, talento: ConfiguracionDeTalento, referencia: string, opciones: Required<Pick<OpcionesDelRepartidor, "anotar" | "pedirALaFuncion">> & OpcionesDelRepartidor): Promise<CabeceraDeUnEnlace | null> {
  const { anotar, pedirALaFuncion, guardado } = opciones;
  const clave = new Request(`${PROTOCOLO_DE_LA_API}//${talento.direccion}${CABECERA_DE_UN_AVISO.camino}${CODIGO_AL_FINAL.exec(referencia)?.[1] ?? referencia}`);
  // Quien prueba otra versión no lee ni deja nada guardado: lo suyo les llegaría a todos.
  const conGuardado = guardado !== undefined && !pedido.headers.has(ENCABEZADOS.pedirVersion);
  if (conGuardado) {
    const guardada = await buscarLoGuardado(guardado, clave, anotar);
    if (guardada !== undefined) return (await guardada.json()) as CabeceraDeUnEnlace;
  }
  if (talento.secreto === null) return null;
  // Las imágenes y los marcos de otra web no gastan el cupo de quien la visita.
  if (loPideOtraWebPorDetras(pedido, new URL(pedido.url).origin)) return null;
  const ip = ipDe(pedido);
  if ((await pasaElFreno(talento.frenoDeLaApi, claveDelFreno(ip), VARIABLES.frenoDeLaApi, anotar)) !== true) return null;
  const pedida = new URL(`${PROTOCOLO_DE_LA_API}//${talento.direccion}${CABECERA_DE_UN_AVISO.camino}${referencia}`);
  let cabecera: unknown;
  try {
    const respuesta = await pedirALaFuncion(new Request(direccionEnLaFuncion(talento.funcion, pedida), {
      headers: encabezadosParaLaFuncion(new Request(pedida, { headers: { accept: "application/json" } }), { funcion: talento.funcion, region: talento.region, secreto: talento.secreto }, ip),
      redirect: "manual",
      signal: AbortSignal.timeout(CABECERA_DE_UN_AVISO.esperaMs),
    }));
    if (respuesta.status !== 200) {
      await respuesta.body?.cancel();
      anotar(`La función talento respondió ${String(respuesta.status)} a una cabecera: salió la web sin ella.`);
      return null;
    }
    cabecera = await respuesta.json();
  } catch (error) {
    anotar(`La función talento no dio la cabecera: ${nombreDelError(error)}`);
    return null;
  }
  if (!esUnaCabecera(cabecera)) {
    anotar("La función talento respondió algo que no es una cabecera: salió la web sin ella.");
    return null;
  }
  if (conGuardado) {
    const paraGuardar = Response.json(cabecera, { headers: { "cache-control": `public, s-maxage=${String(CABECERA_DE_UN_AVISO.guardarS)}` } });
    if (opciones.contexto === undefined) await guardar(guardado, clave, paraGuardar, anotar);
    else opciones.contexto.waitUntil(guardar(guardado, clave, paraGuardar, anotar));
  }
  return cabecera;
}

/**
 * La página de la web con la cabecera de un aviso: 200 si está a la vista (o
 * lleva a su dirección, con la consulta que traía), 404 sin datos si no está, y
 * la web como es si no se pudo saber.
 */
async function paginaDeUnAviso(pedido: Request, talento: ConfiguracionDeTalento, referencia: string, opciones: Required<Pick<OpcionesDelRepartidor, "anotar" | "pedirALaFuncion">> & OpcionesDelRepartidor): Promise<Response> {
  const direccion = new URL(pedido.url);
  const cabecera = await cabeceraDeUnAviso(pedido, talento, referencia, opciones);
  if (cabecera?.visible === true && cabecera.camino !== null && cabecera.camino !== direccion.pathname) {
    const salto = paginaDeTalento(new Response(null, { status: 302, headers: { location: `${cabecera.camino}${direccion.search}` } }));
    // No se guarda: un aviso cerrado deja de llevar a ninguna parte.
    salto.headers.set("cache-control", "no-store");
    return salto;
  }
  // El archivo se pide sin las condiciones de quien pide: se arma siempre entero.
  const archivo = await talento.paginas.fetch(new Request(new URL("/", pedido.url), { method: "GET" }));
  if (cabecera === null || archivo.status !== 200) return paginaDeTalento(pedido.method === "HEAD" ? new Response(null, archivo) : archivo);
  const [abre, cierra] = MARCAS_DE_LA_CABECERA;
  const texto = await archivo.text();
  const desde = texto.indexOf(abre);
  const hasta = texto.indexOf(cierra, desde);
  if (desde < 0 || hasta < 0) opciones.anotar("La web de Talento no trae las marcas de la cabecera: salió como está.");
  // Cortando por las marcas: un «$» del puesto no cambia el resultado.
  const armada = desde < 0 || hasta < 0 ? texto : `${texto.slice(0, desde)}${cabecera.cabecera}${texto.slice(hasta + cierra.length)}`;
  const encabezados = new Headers(archivo.headers);
  for (const nombre of ["etag", "last-modified", "content-length", "content-encoding"]) encabezados.delete(nombre);
  return paginaDeTalento(new Response(pedido.method === "HEAD" ? null : armada, { status: cabecera.visible ? 200 : 404, headers: encabezados }));
}

/** Si el pedido es una navegación del navegador (un GET o HEAD que pide una página, como la vuelta de Google), y no un programa. */
const esNavegacion = (pedido: Request): boolean =>
  (pedido.method === "GET" || pedido.method === "HEAD") && (pedido.headers.get("accept") ?? "").toLowerCase().includes(API_RETIRADA.navegacion);

/**
 * /api en la dirección del panel, desde que se retiró la entrada vieja
 * (API_RETIRADA): 410 «no_disponible» en JSON, sin leer el cuerpo, sin la
 * función ni el freno, por https o sin cifrar. A una navegación, la portada.
 */
function apiRetirada(pedido: Request): Response {
  if (esNavegacion(pedido)) {
    return new Response(null, { status: ESTADO_HACIA_LA_PORTADA, headers: { location: PORTADA_DEL_PANEL, "cache-control": "no-store", ...SOLO_CON_CIFRADO } });
  }
  return fallo(API_RETIRADA.estado, ERRORES.noDisponible, SOLO_CON_CIFRADO);
}

// ---------------------------------------------------------------------------
// La web nueva (con el interruptor encendido)
// ---------------------------------------------------------------------------

/**
 * El panel con la web nueva encendida
 * (arquitectura/funciones/2026-12-12-la-web-se-publica-sola):
 *   - /api va a la función gestion (apiDeGestion);
 *   - la espera y el inicio viejo (HACIA_LA_ENTRADA) llevan a la entrada;
 *   - un archivo fijo que existe sale como hoy, con su seguridad: el aviso de
 *     privacidad, la marca;
 *   - toda otra página, también la raíz, recibe el index.html de la web
 *     (CARPETA_DE_LA_WEB), que arma la página en el navegador.
 */
async function repartirLaWeb(pedido: Request, configuracion: Configuracion, gestion: Gestion, anotar: (mensaje: string) => void, pedirALaFuncion: (pedido: Request) => Promise<Response>): Promise<Response> {
  const camino = new URL(pedido.url).pathname;
  if (esDeLaApi(camino)) return await apiDeGestion(pedido, configuracion, gestion, anotar, pedirALaFuncion);
  if (esHaciaLaEntrada(camino)) {
    return new Response(null, { status: ESTADO_HACIA_LA_PORTADA, headers: { location: ENTRADA_DE_LA_WEB, "cache-control": "no-store", ...SOLO_CON_CIFRADO } });
  }
  if (camino !== "/") {
    const archivo = await configuracion.paginas.fetch(pedido);
    if (archivo.status !== 404) return conSeguridad(archivo);
  }
  const metodo = pedido.method === "HEAD" ? "HEAD" : "GET";
  const indice = await configuracion.paginas.fetch(new Request(new URL(CARPETA_DE_LA_WEB, pedido.url), { method: metodo }));
  if (indice.status !== 200) anotar(`La web no está entre los archivos fijos: ${CARPETA_DE_LA_WEB} respondió ${String(indice.status)}.`);
  return conSeguridad(indice);
}

/** Si un camino es una de las páginas que, encendida, llevan a la entrada (HACIA_LA_ENTRADA), o cuelga de ellas. */
const esHaciaLaEntrada = (camino: string): boolean => HACIA_LA_ENTRADA.some((base) => camino === base || camino.startsWith(`${base}/`));

/**
 * Un error de /api del panel con la web encendida, como los del servidor: un
 * problema (TIPO_DEL_PROBLEMA) con la clave de su texto, que nadie guarda en el
 * camino. A una navegación, la entrada: una persona nunca ve un JSON.
 */
function errorDeLaWeb(pedido: Request, estado: number, clave: string, extra: Readonly<Record<string, string>> = {}, entrada: string = ENTRADA_DE_LA_WEB): Response {
  if (esNavegacion(pedido)) {
    return new Response(null, { status: ESTADO_HACIA_LA_PORTADA, headers: { location: entrada, "cache-control": SIN_GUARDAR_EN_EL_CAMINO, ...SOLO_CON_CIFRADO, ...extra } });
  }
  return new Response(JSON.stringify({ type: "about:blank", title: clave, status: estado, clave }), {
    status: estado,
    headers: { "content-type": TIPO_DEL_PROBLEMA, "cache-control": SIN_GUARDAR_EN_EL_CAMINO, ...SOLO_CON_CIFRADO, ...extra },
  });
}

/**
 * Quita de lo que responde gestion toda cookie con Domain: las del panel son solo
 * de su dirección (__Host-coddvisor-gestion). Con Domain, el navegador la
 * mandaría también a la comunidad, a www y a talento, y la comunidad la
 * reenviaría a su función. Lo anota sin la cookie.
 */
function quitarLasCookiesDeLaZona(encabezados: Headers, anotar: (mensaje: string) => void, nombre: string, lugar: string): void {
  const cookies = encabezados.getSetCookie();
  const propias = cookies.filter((cookie) => dominioDeLaCookie(cookie) === null);
  if (propias.length === cookies.length) return;
  anotar(`${nombre} respondió ${String(cookies.length - propias.length)} cookie(s) con Domain: no salen ${lugar}.`);
  encabezados.delete("set-cookie");
  for (const cookie of propias) encabezados.append("set-cookie", cookie);
}

/** El tipo de una respuesta sin sus parámetros y en minúsculas. */
const esenciaDelTipo = (respuesta: Response): string => (respuesta.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";

/**
 * Adónde y cómo llega /api a una función de Supabase que atiende una web: la de
 * gestion (la web nueva del panel) o la de Talento. Lo que difiere entre las dos
 * es solo esto; lo demás (el cifrado, el freno, el contrato con la función, lo que
 * sale al navegador) es lo mismo y vive en apiDeUnaFuncion.
 */
interface DestinoDeLaApi {
  /** La función, su región y su secreto: null si el secreto falta, es corto o lleva algo que no es una letra visible de ASCII, y entonces /api responde que no se pudo. */
  readonly funcion: URL;
  readonly region: string;
  readonly secreto: string | null;
  /** El nombre de la función, como lo dicen el registro y los avisos. */
  readonly nombre: string;
  /** De quién es esta /api, para el registro: «del panel», «de Talento». */
  readonly lugar: string;
  /** El nombre de la variable de su secreto, para el registro (nunca su valor). */
  readonly variableDelSecreto: string;
  /** El secreto de otra función que este no puede repetir, con el nombre de su variable, o null. */
  readonly otroSecreto: { readonly variable: string; readonly valor: string } | null;
  /** Adonde lleva una navegación que no se pudo atender: una persona nunca ve un JSON. */
  readonly entrada: string;
  /** Las claves de texto de lo que dice el Worker cuando no reenvía. */
  readonly errores: { readonly sinServidor: string; readonly demasiados: string };
  /** Lo que además lleva toda respuesta de esta /api, también un error. */
  readonly encabezados: Readonly<Record<string, string>>;
  /**
   * El cuerpo más largo que se reenvía, en bytes, con la clave de texto de lo
   * que responde si pasa: el cuerpo se lee hasta ahí y lo que pasa no llega a la
   * función. Toda /api tiene el suyo, el de su servidor: ninguna pasa el cuerpo
   * sin leerlo.
   */
  readonly tope: { readonly largo: number; readonly clave: string };
  /**
   * La clave con que se rechaza, antes de contar en ningún freno, lo que otra web
   * pide por detrás (loPideOtraWebPorDetras); null si no se rechaza.
   */
  readonly otroOrigen: string | null;
  /**
   * Un segundo freno por IP, solo para los caminos que dice, después del de /api;
   * null si no hay. A esos caminos solo llega un POST de la propia web: lo demás
   * se rechaza antes de contar en ningún freno (deLaPropiaWeb), con 405 o 403 y
   * la clave de otroOrigen.
   */
  readonly frenoAparte: { readonly freno: Freno; readonly nombre: string; readonly cuenta: (camino: string) => boolean; readonly otroOrigen: string } | null;
}

/**
 * Si el navegador no dice que el pedido viene de otra web. Sin Sec-Fetch-Site y
 * sin Origin se acepta: un navegador viejo no los manda, y quien no es un
 * navegador escribe los que quiera y solo gasta el cupo de su propia conexión.
 */
function deLaPropiaWeb(pedido: Request, origen: string): boolean {
  const sitio = pedido.headers.get("sec-fetch-site");
  const desde = pedido.headers.get("origin");
  return (sitio === null || sitio === "same-origin") && (desde === null || desde === origen);
}

/**
 * Si otra web lo hace pedir sin que la persona salga de ella: una imagen, un
 * marco, un formulario o un programa de su página. Una página entera pedida con
 * GET o HEAD (un enlace, la vuelta de Google) no cuenta como eso: la persona la ve.
 */
function loPideOtraWebPorDetras(pedido: Request, origen: string): boolean {
  if (deLaPropiaWeb(pedido, origen)) return false;
  const paraLeer = pedido.method === "GET" || pedido.method === "HEAD";
  const destino = pedido.headers.get("sec-fetch-dest");
  return !(paraLeer && (destino === null || destino === "document"));
}

/**
 * Si un encabezado es de lo que agrega Supabase (ENCABEZADOS_DE_SUPABASE), por
 * su nombre, escrito como sea. La misma regla la usa «Comprobar» para ver que no
 * sale por la comunidad.
 */
export function esDeSupabase(nombre: string): boolean {
  const { comienzos, nombres } = ENCABEZADOS_DE_SUPABASE;
  const enMinusculas = nombre.toLowerCase();
  return nombres.includes(enMinusculas) || comienzos.some((comienzo) => enMinusculas.startsWith(comienzo));
}

/** Quita de lo que responde una función lo que agrega Supabase (esDeSupabase): en /api de gestion y de Talento, y en la comunidad (deLaComunidad). */
function quitarLoDeSupabase(encabezados: Headers): void {
  for (const nombre of [...encabezados.keys()]) {
    if (esDeSupabase(nombre)) encabezados.delete(nombre);
  }
}

/**
 * /api de una web con la función de Supabase que la atiende: solo por https (si
 * no, a la misma dirección por https, sin leer nada), con el freno por IP de /api,
 * a la función con su región, la IP de la persona, su propio secreto y el cuerpo
 * hasta su tope. Los caminos del freno aparte pasan además por ese, y cada corte
 * suyo deja una línea en el registro, sin la IP. Lo que responde sale con SIN_GUARDAR_EN_EL_CAMINO,
 * sin lo que agrega Supabase y sin las cookies que el navegador rechazaría. Si
 * el freno corta, el cuerpo pasa del tope o no se puede leer, el freno o la
 * función no responden, o responde Supabase en su lugar con su propia falla
 * (500 o más, sin ser un problema del servidor), un error con su clave de texto.
 */
async function apiDeUnaFuncion(pedido: Request, frenoDeLaApi: Freno, destino: DestinoDeLaApi, anotar: (mensaje: string) => void, pedirALaFuncion: (pedido: Request) => Promise<Response>): Promise<Response> {
  const direccion = new URL(pedido.url);
  const error = (estado: number, clave: string, extra: Readonly<Record<string, string>> = {}): Response => errorDeLaWeb(pedido, estado, clave, { ...destino.encabezados, ...extra }, destino.entrada);
  if (direccion.protocol !== PROTOCOLO_DE_LA_API) {
    const segura = new URL(direccion.href);
    segura.protocol = PROTOCOLO_DE_LA_API;
    return new Response(null, { status: 308, headers: { location: segura.href, "cache-control": SIN_GUARDAR_EN_EL_CAMINO, ...destino.encabezados } });
  }
  const secreto = destino.secreto;
  if (secreto === null) {
    anotar(`${destino.variableDelSecreto}: falta, tiene menos de ${String(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto)} caracteres o lleva algo que no es una letra visible de ASCII: /api ${destino.lugar} no llega a ${destino.nombre}.`);
    return error(503, destino.errores.sinServidor);
  }
  if (destino.otroSecreto !== null && secreto === destino.otroSecreto.valor) {
    anotar(`${destino.variableDelSecreto} es el mismo de ${destino.otroSecreto.variable}: quien tuviera uno abriría las dos funciones, y /api ${destino.lugar} no llega a ${destino.nombre}.`);
    return error(503, destino.errores.sinServidor);
  }
  // Antes de contar: con imágenes o formularios, otra web gastaría el cupo de
  // quien la visita. Sin anotar: cada pedido ajeno sumaría una línea.
  const aparte = destino.frenoAparte !== null && destino.frenoAparte.cuenta(direccion.pathname) ? destino.frenoAparte : null;
  if (aparte !== null) {
    if (pedido.method !== "POST") return error(405, aparte.otroOrigen, { allow: "POST" });
    if (!deLaPropiaWeb(pedido, direccion.origin)) return error(403, aparte.otroOrigen);
  }
  if (destino.otroOrigen !== null && loPideOtraWebPorDetras(pedido, direccion.origin)) return error(403, destino.otroOrigen);
  const ip = ipDe(pedido);
  const pasa = await pasaElFreno(frenoDeLaApi, claveDelFreno(ip), VARIABLES.frenoDeLaApi, anotar);
  if (pasa === null) return error(503, destino.errores.sinServidor);
  if (!pasa) return error(429, destino.errores.demasiados, { "retry-after": String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS) });
  if (aparte !== null) {
    const tambien = await pasaElFreno(aparte.freno, claveDelFreno(ip), aparte.nombre, anotar);
    if (tambien === null) return error(503, destino.errores.sinServidor);
    if (!tambien) {
      anotar(`El freno ${aparte.nombre} cortó un pedido.`);
      return error(429, destino.errores.demasiados, { "retry-after": String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS) });
    }
  }
  // La consulta va entera, menos el parámetro con que Supabase deja elegir la región.
  const pedida = new URL(direccion.href);
  for (const nombre of [...pedida.searchParams.keys()]) if (nombre.toLowerCase() === PARAMETRO_DE_LA_REGION.toLowerCase()) pedida.searchParams.delete(nombre);
  // Un HEAD se pide como GET, como en la comunidad: Supabase no atiende HEAD. El
  // cuerpo se lee hasta su tope, y lo que pasa no sale del Worker.
  const esHead = pedido.method === "HEAD";
  const conCuerpo = pedido.method !== "GET" && !esHead && pedido.body !== null;
  let cuerpo: Uint8Array<ArrayBuffer> | null = null;
  if (conCuerpo) {
    try {
      cuerpo = await cuerpoConTope(pedido, destino.tope.largo);
    } catch (falla) {
      // Quien pidió cortó el envío a mitad: no tumba al Worker.
      anotar(`El cuerpo de un pedido ${destino.lugar} no se pudo leer: ${nombreDelError(falla)}`);
      return error(400, destino.tope.clave);
    }
    if (cuerpo === null) return error(413, destino.tope.clave);
  }
  const reenviado = new Request(direccionEnLaFuncion(destino.funcion, pedida), {
    method: esHead ? "GET" : pedido.method,
    headers: encabezadosParaLaFuncion(pedido, { funcion: destino.funcion, region: destino.region, secreto }, ip),
    redirect: "manual",
    ...(cuerpo === null ? {} : { body: cuerpo }),
  });
  let respuesta: Response;
  try {
    respuesta = await pedirALaFuncion(reenviado);
  } catch (falla) {
    anotar(`La función ${destino.nombre} no respondió: ${nombreDelError(falla)}`);
    return error(502, destino.errores.sinServidor);
  }
  if (respuesta.status >= PRIMER_ESTADO_DE_FALLA && esenciaDelTipo(respuesta) !== TIPO_DEL_PROBLEMA) {
    anotar(`La función ${destino.nombre} respondió ${String(respuesta.status)} sin un problema del servidor: lo respondió Supabase en su lugar.`);
    await respuesta.body?.cancel();
    return error(respuesta.status, destino.errores.sinServidor);
  }
  // A una navegación, un error (el del servidor, o uno que respondió Supabase en su
  // lugar, como 404 si la función no está o 401 si pide un JWT) la lleva a la
  // entrada: una persona nunca ve un JSON. A lo que pide la web, pasa como vino.
  if (respuesta.status >= 400 && esNavegacion(pedido)) {
    await respuesta.body?.cancel();
    return error(respuesta.status, destino.errores.sinServidor);
  }
  const salida = new Response(esHead ? null : respuesta.body, respuesta);
  if (esHead) await respuesta.body?.cancel();
  salida.headers.set("cache-control", SIN_GUARDAR_EN_EL_CAMINO);
  for (const nombre of ENCABEZADOS_DE_LAS_CACHES) salida.headers.delete(nombre);
  quitarLoDeSupabase(salida.headers);
  // Lo que la función y el Worker se dicen no sale a la persona, ni aunque la función lo repita.
  salida.headers.delete(ENCABEZADOS.secreto);
  salida.headers.delete(ENCABEZADOS.ip);
  for (const [nombre, valor] of Object.entries({ ...SOLO_CON_CIFRADO, ...destino.encabezados })) salida.headers.set(nombre, valor);
  quitarLasCookiesAjenas(salida.headers, direccion.hostname);
  quitarLasCookiesDeLaZona(salida.headers, anotar, destino.nombre, destino.lugar);
  return salida;
}

/** /api del panel con la web encendida: a la función gestion, con su propio secreto, distinto del de la comunidad. */
function apiDeGestion(pedido: Request, configuracion: Configuracion, gestion: Gestion, anotar: (mensaje: string) => void, pedirALaFuncion: (pedido: Request) => Promise<Response>): Promise<Response> {
  return apiDeUnaFuncion(pedido, configuracion.frenoDeLaApi, {
    nombre: "gestion", lugar: "del panel", variableDelSecreto: VARIABLES.secretoDeGestion,
    funcion: gestion.funcion, region: gestion.region, secreto: gestion.secreto,
    otroSecreto: { variable: VARIABLES.secreto, valor: configuracion.secreto },
    entrada: ENTRADA_DE_LA_WEB, errores: ERRORES_DE_LA_WEB, encabezados: {},
    // El tope del servidor del sistema, más ancho que el de Talento: por qué, en
    // LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA (aplicaciones/servidor/src/sistema.ts).
    tope: { largo: LIMITES_DEL_REPARTIDOR.largoMaximoDelPedidoDeGestion, clave: ERRORES_DE_LA_WEB.largo },
    frenoAparte: null,
    otroOrigen: null,
  }, anotar, pedirALaFuncion);
}

