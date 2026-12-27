/**
 * Lo que el repartidor necesita saber, en un solo lugar: los nombres de lo que
 * recibe de Cloudflare, los encabezados que acuerda con la función del
 * servicio, los encabezados de seguridad de las páginas y sus límites técnicos
 * (03-nada-fijo-en-el-codigo.md, «Lo que sí va en el código»).
 *
 * Lo que puede variar por despliegue no está aquí: la dirección de la función,
 * su región y el secreto compartido llegan como variables del Worker. Las pone
 * el flujo «Desplegar el repartidor» de GitHub Actions
 * (herramientas/repartidor/LEEME.md).
 */

/** Los nombres de lo que Cloudflare le entrega al Worker en `env`. */
export const VARIABLES = {
  /** Los archivos de las páginas (Workers static assets). */
  paginas: "ASSETS",
  /** El freno por IP de todo /api (enlace de límite de velocidad de Workers). */
  frenoDeLaApi: "FRENO_DE_LA_API",
  /** Solo de Talento: el freno de empezar a entrar (R32, RF-TAL-01). */
  frenoDeEntrar: "FRENO_DE_ENTRAR",
  /** El freno por IP de la búsqueda de la comunidad, la página que más le cuesta a la base. */
  frenoDeBuscar: "FRENO_DE_BUSCAR",
  /** La dirección de la función «servicio»: https://<ref>.supabase.co/functions/v1/servicio. */
  funcion: "CODDVISOR_FUNCION_DIRECCION",
  /** La región donde debe correr la función, la misma de la base (sa-east-1). */
  region: "CODDVISOR_FUNCION_REGION",
  /** El secreto que la función exige para creer que el pedido viene del repartidor. */
  secreto: "CODDVISOR_REPARTIDOR_SECRETO",
  /**
   * La dirección del panel (app.coddvisor.com), solo el nombre. La saca el
   * armado del origen del panel que lee también el servicio (CODDVISOR_ORIGEN).
   * El Worker atiende el panel solo en esta dirección.
   */
  panel: "CODDVISOR_PANEL_DIRECCION",
  /**
   * La dirección de la comunidad (comunidad.coddvisor.com), solo el nombre. La
   * saca el armado del origen de la comunidad que lee también el servicio
   * (CODDVISOR_COMUNIDAD_ORIGEN): una sola dirección para los dos. Es opcional:
   * sin ella, el Worker atiende solo app.coddvisor.com, como antes
   * (comunidad-etapa-2.md, sección 1). A cualquier otra dirección le responde
   * que no existe.
   */
  comunidad: "CODDVISOR_COMUNIDAD_DIRECCION",
  /**
   * El interruptor de la web nueva (arquitectura/funciones/2026-12-12-la-web-se-publica-sola):
   * la dirección de la función «gestion» (https://<proyecto>.supabase.co/functions/v1/gestion)
   * y su región. Van las dos o ninguna. Sin las dos, el panel responde como hoy:
   * la página de espera y /api retirada. Las pone el armado desde las variables
   * de base-real del mismo nombre (herramientas/repartidor/despliegue.ts,
   * revisarGestion), que se niega con una sola.
   */
  gestion: "CODDVISOR_GESTION_DIRECCION",
  regionDeGestion: "CODDVISOR_GESTION_REGION",
  /**
   * El secreto que la función «gestion» exige (GESTION_REPARTIDOR_SECRETO en
   * Supabase): uno propio, no el de la comunidad, para que quien tenga uno no
   * abra las dos. Lo pone el flujo «Desplegar la gestión» con «nuevo».
   */
  secretoDeGestion: "CODDVISOR_GESTION_SECRETO",
  /**
   * Talento (R9, decisión 17): este Worker es el de talento.coddvisor.com y no el
   * del panel. Son cuatro variables que el armado saca del entorno «talento» de
   * GitHub (herramientas/repartidor/despliegue.ts), sin ninguna dirección escrita
   * en el código: el nombre de la dirección que atiende (talento.coddvisor.com),
   * la función «talento» de Supabase con su región, y el secreto que esa función
   * exige (REPARTIDOR_SECRETO en Supabase). Un Worker es del panel o de Talento,
   * nunca los dos: con estas cuatro, las del panel no van.
   */
  talento: "CODDVISOR_TALENTO_DIRECCION",
  funcionDeTalento: "CODDVISOR_TALENTO_FUNCION_DIRECCION",
  regionDeTalento: "CODDVISOR_TALENTO_REGION",
  secretoDeTalento: "CODDVISOR_TALENTO_SECRETO",
  /**
   * Los metadatos de la versión que corre (version metadata binding: su número
   * en «id»), para decir qué versión respondió (ENCABEZADOS.version). Los pone
   * Cloudflare con la configuración que arma el despliegue
   * (developers.cloudflare.com/workers/runtime-apis/bindings/version-metadata/).
   */
  version: "CF_VERSION_METADATA",
} as const;

/**
 * Lo que el repartidor y la función se dicen (el contrato entre las dos
 * piezas). La función rechaza con 403 todo pedido sin el secreto o con otro
 * valor, y solo cree la IP si el secreto vale.
 */
export const ENCABEZADOS = {
  /** Supabase atiende el pedido en esta región (supabase.com/docs/guides/functions/regional-invocation). */
  region: "x-region",
  /** El secreto compartido con la función. */
  secreto: "x-coddvisor-repartidor",
  /** La IP de la persona. La función no puede leerla de cf-connecting-ip: ahí llega la del Worker. */
  ip: "x-coddvisor-ip",
  /** Donde Cloudflare pone la IP de quien pide. El Worker la lee de aquí. */
  ipDeCloudflare: "cf-connecting-ip",
  /**
   * Lo pone solo el reloj (pedirLaCopia) en el pedido de la copia de las guías:
   * así el servicio la reconoce por algo propio, no solo porque el Worker cierra
   * su camino. Si alguien de afuera lo manda, el Worker lo descarta (NO_SE_REENVIAN).
   * Es el mismo del servicio (una prueba exige que digan igual).
   */
  reloj: "x-coddvisor-reloj",
  /**
   * El tipo de lo que responde la comunidad, por su nombre (TIPOS_DE_LA_COMUNIDAD).
   * Lo pone la función, porque Supabase cambia a text/plain el text/html de lo
   * que responde una función por su dirección
   * (supabase.com/docs/guides/functions/limits, leída el 28-nov-2026). El Worker
   * pone el tipo de verdad desde su lista y lo quita de la respuesta. Es el
   * ENCABEZADO_DEL_TIPO del servicio; una prueba exige que digan igual.
   */
  tipo: "x-coddvisor-tipo",
  /**
   * Lo pone el Worker en lo que sirve de lo guardado, para que se pueda ver con
   * curl que la memoria guarda (herramientas/repartidor/LEEME.md, paso 8).
   */
  guardada: "x-coddvisor-guardada",
  /**
   * El encabezado de Cloudflare que pide una versión del Worker que está en
   * línea, también con el 0 % de las visitas: «coddvisor-app="<versión>"»
   * (developers.cloudflare.com/workers/versions-and-deployments/version-overrides/,
   * leída el 12-dic-2026). Lo usa la publicación en dos pasos para probar la
   * versión nueva antes de que la vea nadie (herramientas/repartidor/despliegue.ts).
   */
  pedirVersion: "cloudflare-workers-version-overrides",
  /**
   * El número de la versión que respondió (VARIABLES.version). Va solo en lo que
   * se pidió con ENCABEZADOS.pedirVersion, y solo si ese encabezado pide esta
   * misma versión: así la publicación sabe si respondió la que quería, y a nadie
   * le dice un número que no conocía.
   */
  version: "x-coddvisor-version",
  /**
   * Pregunta qué versión responde, sin elegirla: con él, el Worker dice su número
   * (ENCABEZADOS.version) aunque el pedido no pida ninguna. Lo usa la publicación
   * después del 100 %, para saber que ya responde la nueva a quien no pide nada.
   * Solo revela la versión que recibe cualquiera.
   */
  preguntarVersion: "x-coddvisor-que-version",
  /**
   * Pregunta en qué región corrió la función. Con él, en la comunidad, el Worker
   * dice esa región (ENCABEZADOS.regionEnQueCorrio) en lo que llegó de la
   * función, aunque quite la de Supabase con todo lo que agrega Supabase
   * (ENCABEZADOS_DE_SUPABASE). Lo usa «Desplegar el servicio» para comprobar
   * por el Worker que la función corre en la región de la base
   * (herramientas/desplegar/desplegar.mjs). La región no es reservada: este
   * repositorio, que es público, la dice. El proyecto, la versión y los
   * números de cada pedido no salen nunca.
   */
  preguntarRegion: "x-coddvisor-que-region",
  /**
   * La región en que corrió la función, como la dijo Supabase
   * (REGION_DE_SUPABASE), y solo si tiene la forma de una región. Va solo a
   * quien la preguntó (ENCABEZADOS.preguntarRegion), en lo que llegó de la
   * función: no en lo guardado ni en un aviso del Worker, y nunca se guarda.
   */
  regionEnQueCorrio: "x-coddvisor-region",
} as const;

/**
 * Donde Supabase dice en qué región corrió la función
 * (supabase.com/docs/guides/functions/regional-invocation). Es uno de
 * ENCABEZADOS_DE_SUPABASE, así que no sale: el Worker lo lee antes de quitarlo
 * para decírselo a quien pregunta (ENCABEZADOS.preguntarRegion). Es el mismo
 * que lee «Desplegar el servicio» cuando llama directo a la función
 * (herramientas/desplegar/supabase.ts); una prueba exige que digan igual.
 */
export const REGION_DE_SUPABASE = "x-sb-edge-region";

/**
 * El tipo de cada cosa que responde la comunidad, por el nombre que manda la
 * función en ENCABEZADOS.tipo. Son los TIPOS_DE_LA_COMUNIDAD del servicio
 * (aplicaciones/servicio/comunidad/rutas.ts); una prueba exige que digan igual.
 * Un nombre que no está aquí deja el tipo que vino.
 */
export const TIPOS_DE_LA_COMUNIDAD = {
  html: "text/html; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  texto: "text/plain; charset=utf-8",
} as const;

/** Lo que dice ENCABEZADOS.guardada en lo que sale de lo guardado. */
export const SALIO_DE_LO_GUARDADO = "si";

/**
 * Lo que nunca se reenvía tal como llega. Los dos del contrato los pone el
 * repartidor (si la persona los manda, se descartan). `host` lo pone fetch con
 * la dirección de la función.
 */
export const NO_SE_REENVIAN: readonly string[] = [ENCABEZADOS.secreto, ENCABEZADOS.ip, ENCABEZADOS.region, ENCABEZADOS.reloj, "host"];

/** El prefijo de todo lo que atiende la función del servicio. */
export const PREFIJO_DE_LA_API = "/api/";

/**
 * El camino con que el Worker le pasa a la función lo de la comunidad: la
 * página «/hilo/...» de comunidad.coddvisor.com llega como «/comunidad/hilo/...».
 * Es el mismo del servicio (aplicaciones/servicio/comunidad/rutas.ts); una
 * prueba exige que digan igual. Así ninguna página de la comunidad sale por
 * app.coddvisor.com, ni una ruta de /api por la comunidad.
 */
export const PREFIJO_DE_LA_COMUNIDAD = "/comunidad";

/**
 * Lo que atiende la comunidad: los métodos con que se piden sus páginas. Hoy
 * el servicio solo tiene páginas para leer (comunidad-etapa-2.md, sección 3).
 * Son los METODOS_DE_LA_COMUNIDAD del servicio
 * (aplicaciones/servicio/comunidad/rutas.ts); una prueba exige que digan igual.
 * A otro método, el Worker le responde lo mismo que el servicio (405, esta
 * lista en `allow` y el aviso «no existe», AVISOS_DE_LA_COMUNIDAD.noExiste), sin
 * leer el cuerpo, sin el freno y sin llamar a la función: el servicio lo
 * rechazaría siempre (revisión de seguridad de la #651). Cuando el servicio
 * tenga rutas que escriben (secciones 2 y 18), su método entra en las dos
 * listas, y el Worker lo reenvía con su cuerpo, hasta
 * LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido. La lista dice qué sabe atender el
 * código, no dónde se puede escribir: abrir cada país sigue siendo una fila de
 * comunidad.apertura (sección 3).
 */
export const METODOS_DE_LA_COMUNIDAD: readonly string[] = ["GET", "HEAD"];

/**
 * Lo que la comunidad sirve de los archivos fijos, sin pasar por la función:
 * sus estilos, los colores y los logos. El resto de su dirección son páginas.
 */
export const ARCHIVOS_DE_LA_COMUNIDAD: readonly string[] = ["/comunidad/", "/marca/", "/diseno/"];

/**
 * Lo único de la consulta que cambia cada página de la comunidad, por su camino:
 * la vista y desde dónde sigue la lista, en el inicio y en cada espacio; lo que
 * se busca, en la búsqueda. Las demás páginas (un hilo, los espacios, la lista
 * para los buscadores, robots.txt) no leen nada de la consulta. Son los CAMINOS
 * y PARAMETROS de aplicaciones/servicio/comunidad/paginas.ts; una prueba exige
 * que digan igual. Lo demás (utm_source, fbclid, o la vista en un hilo) no llega
 * a la función ni arma otra página guardada: si no, cada enlace compartido
 * saltaría la memoria. Con «exacto», el camino entero; si no, lo que empieza así.
 */
export const PARAMETROS_DE_LA_COMUNIDAD: ReadonlyArray<{ readonly camino: string; readonly exacto: boolean; readonly parametros: readonly string[] }> = [
  { camino: "/", exacto: true, parametros: ["vista", "desde"] },
  { camino: "/espacio/", exacto: false, parametros: ["vista", "desde"] },
  { camino: "/buscar", exacto: true, parametros: ["q"] },
];

/** La búsqueda de la comunidad: tiene su propio freno (FRENOS.buscar). Es el camino del servicio (CAMINOS.buscar). */
export const CAMINO_DE_BUSCAR = "/buscar";

/**
 * El ícono que el navegador pide solo, sin que ninguna página lo nombre (las de
 * la comunidad dicen el suyo, /marca/logo/favicon.svg). Se responde que no
 * existe sin llamar a la función.
 */
export const CAMINO_DEL_ICONO = "/favicon.ico";

/**
 * El camino de la copia de las preguntas de las guías (comunidad-etapa-2.md,
 * sección 10), el mismo del servicio (aplicaciones/servicio/comunidad/rutas.ts;
 * una prueba exige que digan igual). Lo pide solo el reloj del Worker: desde
 * afuera, la comunidad responde que no existe, sin llamar a la función.
 */
export const CAMINO_DE_LA_COPIA = "/copia-de-las-guias";

/** Lo que lleva ENCABEZADOS.reloj en el pedido de la copia: el mismo valor del servicio. */
export const RELOJ_DE_LA_COPIA = "copia-de-las-guias";

/**
 * Adonde lleva la raíz de app.coddvisor.com: a la página de espera, mientras se
 * prepara la nueva entrada. Hasta el 11-dic-2026 llevaba a entrar
 * (arquitectura/propuestas/retirar-la-entrada-vieja.md).
 */
export const PORTADA_DEL_PANEL = "/pronto/";

/**
 * Las páginas del panel que se retiraron el 11-dic-2026 con la entrada vieja
 * (arquitectura/propuestas/retirar-la-entrada-vieja.md). Ya no son carpetas de
 * archivos fijos, así que pasan por el Worker: un enlace guardado a una de ellas,
 * o a lo que cuelga de ella (/entrar/segundo-paso), lleva a la portada en vez de
 * a una página en blanco. Un nombre que solo empieza igual (/entrarlo) no.
 */
export const PAGINAS_RETIRADAS: readonly string[] = ["/entrar", "/inicio"];

/**
 * Con qué estado lleva la raíz a la portada: 303, «véase otra» (RFC 9110,
 * sección 15.4.4), que el navegador sigue siempre con GET. La comprobación de
 * después de publicar exige este mismo estado (herramientas/repartidor/despliegue.ts).
 * Con el mismo lleva a la portada una navegación a /api del panel (API_RETIRADA).
 */
export const ESTADO_HACIA_LA_PORTADA = 303;

/**
 * Lo que responde /api en la dirección del panel desde el 11-dic-2026, con la web
 * nueva apagada: la entrada vieja se retiró, y nada de /api llega por ahí a la función ni pasa por el
 * freno (arquitectura/propuestas/retirar-la-entrada-vieja.md). Así nadie abre
 * una cuenta vieja, ni entra a una, sin aviso. La comunidad sigue llegando a la
 * función por su dirección.
 *
 * - estado: 410, «ya no está» (RFC 9110, sección 15.5.11), y no 503, que dice
 *   «falla por un rato»: estas rutas no vuelven, la entrada nueva tendrá las
 *   suyas. La comprobación de «Desplegar el repartidor» exige este estado y este
 *   error (herramientas/repartidor/despliegue.ts); la de «Desplegar el
 *   servicio» los mira y solo avisa, porque el repartidor la espera para
 *   publicar (herramientas/desplegar/configuracion.mjs).
 * - navegacion: a un GET o HEAD que pide una página (como la vuelta de Google),
 *   la portada con ESTADO_HACIA_LA_PORTADA en vez del JSON: una persona nunca ve
 *   un código.
 */
export const API_RETIRADA = {
  estado: 410,
  navegacion: "text/html",
} as const;

/**
 * Con la web nueva encendida (VARIABLES.gestion), dónde están sus archivos
 * entre lo publicado: su index.html es el de esta carpeta, y lo recibe toda
 * página del panel que no es de otro (no es /api, ni un archivo fijo que existe,
 * ni una de HACIA_LA_ENTRADA). Sus archivos cuelgan de aquí y los sirve
 * Cloudflare sin correr el Worker, con los encabezados de _headers.
 */
export const CARPETA_DE_LA_WEB = "/web/";

/** La entrada de la web nueva: adonde llevan HACIA_LA_ENTRADA y una navegación a /api que no se pudo atender. */
export const ENTRADA_DE_LA_WEB = "/entrar";

/**
 * Con la web nueva encendida, las páginas que llevan a la entrada, con lo que
 * cuelga de ellas: la de espera, que hoy es la portada, y el inicio de la
 * entrada vieja. Un nombre que solo empieza igual (/prontos) no. El armado hace
 * que la carpeta de la espera corra el Worker, para que pueda llevar
 * (herramientas/repartidor/despliegue.ts).
 */
export const HACIA_LA_ENTRADA: readonly string[] = ["/pronto", "/inicio"];

/**
 * Los errores que pone el Worker en /api del panel con la web encendida. Van como
 * los del servidor (problem+json, TIPO_DEL_PROBLEMA), con la clave de su texto:
 * la web arma la frase desde su catálogo (paquetes/textos). Las dos primeras las
 * suma la tarea T10 de la-web-se-publica-sola, con su frase de usted; la
 * tercera ya está.
 */
export const ERRORES_DE_LA_WEB = {
  /** La función gestion no respondió, respondió Supabase en su lugar, o el freno mismo falló. */
  sinServidor: "oficina.errores.sin_servidor",
  /** El freno por IP cortó. */
  demasiados: "oficina.errores.demasiados_pedidos",
  /**
   * El cuerpo pasa del tope (largoMaximoDelPedidoDeGestion) o se cortó a mitad:
   * «revise los datos» (identidad.json), el mismo que da el servidor del sistema
   * a un cuerpo de más de su tope. Una prueba de la raíz exige que sea la del
   * servidor y que tenga su frase en el catálogo
   * (herramientas/repartidor-de-talento.test.ts).
   */
  largo: "identidad.errores.datos_invalidos",
} as const;

/**
 * El parámetro de la consulta con que Supabase deja elegir la región de una
 * función, además de x-region (supabase.com/docs/guides/functions/regional-invocation,
 * leída el 12-dic-2026). Lo que va a gestion nunca lo lleva, escrito como sea:
 * la región la pone el Worker.
 */
export const PARAMETRO_DE_LA_REGION = "forceFunctionRegion";

/**
 * Lo que le dice a una caché de Cloudflare o de otro intermediario cuánto guardar,
 * por encima de cache-control (developers.cloudflare.com/cache/concepts/cdn-cache-control/).
 * Lo que responde gestion sale sin ellos: nada de /api se guarda en el camino.
 */
export const ENCABEZADOS_DE_LAS_CACHES: readonly string[] = ["cdn-cache-control", "cloudflare-cdn-cache-control", "surrogate-control"];

/**
 * Lo que Supabase agrega a lo que responde una función: su proyecto, su región,
 * su versión y los números de cada pedido. No lo pone el servidor ni le sirve a
 * la web, y dice detrás de qué proyecto está la función: lo que responde gestion
 * o Talento sale sin ellos (revisión de seguridad del 22-dic-2026), y también
 * lo de la comunidad, que además se guarda para todos. La región tampoco sale
 * así: en la comunidad, el Worker se la dice con lo suyo a quien la pregunta
 * (ENCABEZADOS.preguntarRegion). Se reconocen por cómo empiezan, para que uno
 * nuevo con la misma forma tampoco salga; los que no empiezan así, por su
 * nombre.
 */
export const ENCABEZADOS_DE_SUPABASE: { readonly comienzos: readonly string[]; readonly nombres: readonly string[] } = {
  comienzos: ["sb-", "x-sb-", "x-deno-"],
  nombres: ["x-served-by", "endpoint-load-metrics"],
};

/**
 * Las claves de texto de lo que dice el Worker de Talento cuando no reenvía. La
 * primera es el texto de «falla de nuestro lado, inténtelo otra vez» que ya
 * tiene la entrada de cuentas (identidad.json); la segunda, el de «demasiados
 * pedidos» (talento.json); la tercera, el de «revise los datos» (identidad.json),
 * el mismo que da el servidor a un cuerpo de más de su tope. Una prueba exige
 * que todas estén en el catálogo (herramientas/repartidor-de-talento.test.ts,
 * en la raíz). La cuarta es la del servidor a un cambio pedido desde otra web:
 * el Worker la da antes de contar en el freno de entrar.
 */
export const ERRORES_DE_TALENTO = {
  sinServidor: "identidad.errores.sin_repartidor",
  demasiados: "talento.errores.demasiados_pedidos",
  largo: "identidad.errores.datos_invalidos",
  otroOrigen: "identidad.errores.otro_origen",
} as const;

/**
 * Lo que lleva toda respuesta de Talento hasta que se abra a quien no es del
 * equipo (decisión 17, confirmada por la fundadora el 15-dic-2026): que Google y
 * los demás buscadores no la guarden. Abrir es quitar esto, en su propia solicitud.
 */
export const SIN_BUSCADORES_HASTA_ABRIR: Readonly<Record<string, string>> = {
  "x-robots-tag": "noindex",
};

/**
 * Las dos marcas del index.html de la web de Talento: la puerta reemplaza lo que
 * hay entre ellas por la cabecera de un aviso compartido (RF-TAL-31). Son las
 * mismas de aplicaciones/talento/index.html; una prueba de la web lo exige.
 */
export const MARCAS_DE_LA_CABECERA = ["<!-- cabecera -->", "<!-- /cabecera -->"] as const;

/** La cabecera de un enlace: dónde la arma la función, cuánto la espera la puerta y cuánto la guarda. */
export const CABECERA_DE_UN_AVISO = {
  camino: "/api/talento/publico/cabeceras/",
  guardarS: 60,
  esperaMs: 3000,
} as const;

/** El tipo de un error como los del servidor (RFC 9457): lo que lee la web para buscar su clave. */
export const TIPO_DEL_PROBLEMA = "application/problem+json";

/**
 * Cómo sale todo lo que responde /api del panel con la web encendida, venga de
 * gestion o del Worker: ningún intermediario lo guarda, porque es de un negocio
 * o de una persona (RNF-SEG-01).
 */
export const SIN_GUARDAR_EN_EL_CAMINO = "private, no-store";

/**
 * Cómo empiezan las cookies de Coddvisor: las del panel
 * (aplicaciones/servicio/rutas/http.ts) y la de la comunidad que llega con
 * «Entrar a la comunidad» (comunidad-etapa-2.md, sección 2). Una página pedida
 * con cualquiera de ellas puede ser de alguien en particular: no se guarda ni se
 * sirve de lo guardado. Una prueba exige que toda cookie del servicio empiece así.
 */
export const PREFIJO_DE_LAS_COOKIES = "__Host-coddvisor-";

/**
 * Los avisos fijos de la comunidad: lo que ve quien lee cuando el Worker no trae
 * la página de la función, porque un freno cortó (demasiados), porque el freno
 * o la función no respondieron, o respondió Supabase en su lugar (interno), o
 * porque pidió con un método que la comunidad no atiende (noExiste: la misma
 * página que el servicio responde con su 405). Los arma el despliegue con las
 * páginas del servicio y el catálogo de textos
 * (herramientas/repartidor/despliegue.ts), entre los archivos fijos de la
 * comunidad, y el Worker los sirve con el estado de lo que pasó. Si no están,
 * responde lo de siempre, en JSON.
 */
export const AVISOS_DE_LA_COMUNIDAD = {
  demasiados: "/comunidad/avisos/demasiados",
  interno: "/comunidad/avisos/interno",
  noExiste: "/comunidad/avisos/no-existe",
} as const;

/**
 * Desde este estado, una respuesta es una falla del servidor (los 5xx de RFC
 * 9110, sección 15.6). En la comunidad, una así que no trae ENCABEZADOS.tipo no
 * la armó el servicio, que lo pone en todo lo suyo, también en su propia página
 * de falla: la respondió Supabase, porque la función no arrancó o se pasó de su
 * tiempo o de sus recursos (supabase.com/docs/guides/functions/status-codes,
 * leída el 28-nov-2026). Quien lee ve el aviso «interno» con ese mismo estado.
 * Lo de menos de 500 sale como venga: el paso 8.6 de la guía lo usa para saber
 * que el servicio no atiende la comunidad.
 */
export const PRIMER_ESTADO_DE_FALLA = 500;

/**
 * Nada de afuera ni en línea. Lo leen el Worker y el archivo _headers de las
 * páginas. Hasta el 11-dic-2026 dejaba pasar Cloudflare Turnstile (script-src y
 * frame-src https://challenges.cloudflare.com), la prueba de que es una persona
 * en /entrar/ y en «Abra su negocio con Google»: se fue con esas pantallas
 * (arquitectura/propuestas/retirar-la-entrada-vieja.md).
 */
export const SEGURIDAD_DE_LAS_PAGINAS: Readonly<Record<string, string>> = {
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "cache-control": "no-cache",
};

/**
 * Los archivos que arma la web de Talento (el programa, los estilos, las letras
 * y las imágenes): Vite los deja en /assets/ con la huella de su contenido en el
 * nombre (nombre-HUELLA.ext). Si el contenido cambia, cambia la dirección, así
 * que el navegador los guarda un año sin volver a preguntar (RFC 8246). La
 * página, que dice cuáles pedir, sigue con no-cache. Una prueba de la web exige
 * que lo construido tenga esta forma (aplicaciones/talento/src/enlace-compartido.test.ts).
 */
export const ARCHIVO_CON_HUELLA = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
export const GUARDAR_CON_HUELLA = "public, max-age=31536000, immutable";

/**
 * Las páginas de la comunidad: sin programas, nada de afuera y solo sus estilos,
 * imágenes y letras (las de la marca, en diseno/fuentes). Las pone también el
 * servicio; el Worker las pone otra vez, por si una respuesta llega sin ellas.
 */
export const SEGURIDAD_DE_LA_COMUNIDAD: Readonly<Record<string, string>> = {
  "content-security-policy": "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

/**
 * Las páginas de la oficina, si alguien las pide por la dirección de la
 * comunidad: los archivos fijos no saben de direcciones y las entregan igual.
 * Con «sandbox», el navegador las trata como de ningún sitio: un error en una
 * página de la oficina no llega a lo que la comunidad guarda en el navegador
 * (las llaves de lo sin firma). Y Google no las guarda.
 */
export const OFICINA_FUERA_DE_SU_DIRECCION: Readonly<Record<string, string>> = {
  "content-security-policy": "sandbox",
  "x-robots-tag": "noindex",
};

/**
 * Lo que solo dice app.coddvisor.com, y no el modo local (que corre sin cifrar en
 * la computadora): el navegador que ya entró una vez por https no vuelve a pedir
 * por http durante un año. Sin includeSubDomains a propósito: no toca a www ni a
 * nada más de coddvisor.com. Lo leen el Worker y el archivo _headers.
 */
export const SOLO_CON_CIFRADO: Readonly<Record<string, string>> = {
  "strict-transport-security": "max-age=31536000",
};

/**
 * Lo que responde el repartidor cuando no reenvía. La página del panel lo busca
 * en su catálogo, como los del servicio. En la comunidad, que no tiene programa
 * que lo traduzca, el freno y la falla salen como un aviso fijo
 * (AVISOS_DE_LA_COMUNIDAD).
 */
export const ERRORES = {
  demasiados: "demasiados_intentos",
  interno: "interno",
  largo: "pedido_invalido",
  /** Un pedido a /api sin cifrar (http). Es el mismo que da la función cuando el origen no es el del panel. */
  sinCifrar: "origen",
  /** Una dirección que este Worker no atiende. Es el mismo que da la función a lo que no es una ruta. */
  noExiste: "no_existe",
  /**
   * Un método que la comunidad no atiende (METODOS_DE_LA_COMUNIDAD), cuando su
   * aviso no está entre los archivos fijos. Es el mismo que da el servicio en
   * /api a un método que una ruta no atiende.
   */
  metodo: "metodo",
  /** /api en la dirección del panel, desde que se retiró la entrada vieja (API_RETIRADA). */
  noDisponible: "no_disponible",
} as const;

/** El único protocolo por el que /api se reenvía. */
export const PROTOCOLO_DE_LA_API = "https:";

export const LIMITES_DEL_REPARTIDOR = {
  /**
   * El cuerpo más largo que se reenvía, en bytes. Es un freno grueso, mucho más
   * ancho que lo que lee el servicio por pedido (LIMITES_DEL_SERVICIO.largoMaximoDelPedido,
   * en aplicaciones/servicio/configuracion.ts), para que quepa un lote de la caja
   * (100 sobres) cuando llegue. El tope fino lo pone el servicio.
   */
  largoMaximoDelPedido: 1_048_576,
  /**
   * El cuerpo más largo que se reenvía a la función de Talento, en bytes: el
   * mismo tope del servidor (LARGO_MAXIMO_DEL_CUERPO, en
   * aplicaciones/servidor/src/app.ts), para que lo que el servidor no leería ni
   * salga del Worker. Una prueba de la raíz los mantiene iguales
   * (herramientas/repartidor-de-talento.test.ts).
   */
  largoMaximoDelPedidoDeTalento: 65_536,
  /**
   * El cuerpo más largo que se reenvía a la función gestion, en bytes: el mismo
   * tope del servidor del sistema (LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA, en
   * aplicaciones/servidor/src/sistema.ts, que dice por qué es más ancho que el de
   * Talento), para que lo que el servidor no leería ni salga del Worker. Una
   * prueba de la raíz los mantiene iguales (herramientas/repartidor-de-talento.test.ts).
   */
  largoMaximoDelPedidoDeGestion: 524_288,
  /** Cuántos segundos se le pide a la persona que espere cuando el freno corta. Es el periodo del freno. */
  esperaTrasElFrenoS: 60,
  /** El secreto compartido más corto que se acepta (43 caracteres son 32 bytes en base64url). */
  largoMinimoDelSecreto: 43,
  /**
   * Lo más que se guarda una página de la comunidad que es igual para todos, en
   * segundos, aunque la función pida más (sección 1: algo retirado sigue a la
   * vista como mucho esto).
   */
  guardarComoMuchoS: 60,
  /** Cuánto guarda el navegador la respuesta al ícono que pide solo, en segundos: así no lo vuelve a pedir en el día. */
  guardarElIconoS: 86_400,
} as const;

/**
 * Los frenos por IP, como los declara la configuración del Worker (enlace
 * «ratelimits» de Workers). El periodo solo puede ser 10 o 60 segundos. Cada
 * cuenta es de un solo centro de datos de Cloudflare y se pone al día de a poco:
 * no es un tope exacto ni mundial (developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
 * El número del espacio (namespace_id) es propio de la cuenta de Cloudflare.
 */
export const FRENOS = {
  api: { binding: VARIABLES.frenoDeLaApi, espacio: "1001", pedidos: 600, periodoS: 60 },
  // El espacio 1002 era el del freno de entrar y abrir un negocio, que se fue con
  // /api del panel el 11-dic-2026 (arquitectura/propuestas/retirar-la-entrada-vieja.md).
  // Una búsqueda que no está guardada cuesta una consulta entera a la base: 60
  // por minuto deja buscar a una persona sin apuro, y aun detrás de la IP
  // compartida de una operadora de celular.
  buscar: { binding: VARIABLES.frenoDeBuscar, espacio: "1003", pedidos: 60, periodoS: 60 },
} as const;

/**
 * Los frenos de Talento. El de /api lleva el mismo nombre de enlace que el del
 * panel (el Worker lo lee de ahí), pero su propio espacio: son dos Workers y
 * cada uno cuenta lo suyo. El de entrar corta a quien empieza a entrar muchas
 * veces seguidas desde una conexión, además del de /api (R32, RF-TAL-01): 30 por
 * minuto es la mitad del de la búsqueda de la comunidad, por la IP que comparte
 * una operadora de celular. Talento no tiene la búsqueda, así que no lleva ese.
 * El espacio es propio de la cuenta de Cloudflare.
 */
export const FRENOS_DE_TALENTO = {
  api: { ...FRENOS.api, espacio: "1004" },
  entrar: { binding: VARIABLES.frenoDeEntrar, espacio: "1005", pedidos: 30, periodoS: 60 },
} as const;

/** Empezar a entrar: este camino y lo que cuelga de él. La vuelta de Google va por otro (/api/auth/callback) y no cuenta. */
export const CAMINO_DE_ENTRAR = "/api/auth/sign-in";

/** La clave del freno cuando Cloudflare no dijo la IP (no debería pasar detrás de Cloudflare). */
export const SIN_IP = "sin-ip";

/**
 * Con IPv6, el freno cuenta por la red de la conexión y no por la dirección: una
 * casa, un celular o un servidor alquilado suelen tener un /64 entero (millones
 * de direcciones) y podrían cambiar de dirección en cada pedido. Son las cuatro
 * primeras partes de las ocho de una dirección IPv6.
 */
export const PARTES_DE_LA_RED_IPV6 = 4;
