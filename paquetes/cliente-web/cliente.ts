// Lo que una web pide al servidor, en el mismo origen y con la cookie de la
// sesión. Un error llega como problem+json con su clave de texto: la pantalla
// la muestra desde el catálogo, nunca el código.
//
// Salió de Talento (aplicaciones/talento/src/api.ts, operacion.ts y google.ts)
// para que las dos webs pidan igual. Cada web le dice con qué claves de texto se
// dicen «sin red» y «algo falló», y a qué entrada vuelve Google con un error:
// un paquete no usa un módulo ni conoce las rutas de una aplicación.

export type Respuesta<T> =
  | { readonly ok: true; readonly estado: number; readonly datos: T }
  | {
      readonly ok: false;
      readonly estado: number;
      readonly clave: string;
      /** Qué falta o qué opción quedó mal, por su lugar (problem+json de empleo). */
      readonly detalle?: readonly string[];
    };

/** Las claves de texto con que la web dice lo que no le dijo el servidor. */
export interface ClavesDeError {
  /** Sin red el pedido ni salió: se dice así, no «algo falló de nuestro lado». */
  readonly sinRed: string;
  /** Lo que el servidor no dijo con su clave: es nuestro, no de Google ni de su internet. */
  readonly algoFallo: string;
  /** Un 429 que no trae clave: lo que corta antes de llegar al servidor. Si falta, se dice «algo falló». */
  readonly demasiados?: string;
}

/** Por qué el servidor no hizo lo que pidió la pestaña: la sesión está en otro negocio, o es de otra persona. */
export type NoCoincide = "otro_negocio" | "otra_persona";

interface EnLaPestana {
  readonly cuenta: string;
  /** null: ya entró y todavía no eligió en cuál de sus negocios. */
  readonly negocio: string | null;
}

/** Lo que una pestaña le dice al servidor de sí misma (RNF-SEG-01). */
export interface PestanaDelCliente {
  /** La persona y el negocio en que está; null si no se sabe. Se pregunta en cada pedido. */
  readonly cual: () => EnLaPestana | null;
  /** Los encabezados en que viaja cada uno. */
  readonly encabezados: { readonly cuenta: string; readonly negocio: string };
  /** Lo que ve cualquiera: sale sin decir quién es. Lo de entrar tampoco lo dice. */
  readonly esPublica: (ruta: string) => boolean;
  /**
   * Lo que es de un negocio: su número pendiente (op_id) no pasa a otro. Lo demás,
   * lo público y lo de la persona, conserva el suyo aunque la pestaña cambie de negocio.
   */
  readonly esDeUnNegocio: (ruta: string) => boolean;
  /** Las claves de texto con que el servidor dice que no coincide. */
  readonly claves: { readonly otroNegocio: string; readonly otraPersona: string };
  /** Se llama una vez por cada respuesta que lo dice. La respuesta le llega igual a quien pidió. */
  readonly alNoCoincidir: (motivo: NoCoincide) => void;
}

export interface OpcionesDelCliente {
  readonly claves: ClavesDeError;
  /** La página a la que vuelve Google cuando la entrada falla (con ?error=). */
  readonly rutaDeEntrar: string;
  /**
   * Cuánto se espera una respuesta, en milisegundos. Con el wifi conectado y sin internet, un pedido
   * puede no fallar nunca: pasado el tope, se dice «sin red». Si falta, se espera lo que espere el navegador.
   */
  readonly tope?: number;
  /** Si falta, los pedidos no dicen de qué pestaña salen. */
  readonly pestana?: PestanaDelCliente;
}

export interface OpcionesDelPedido {
  readonly metodo?: "GET" | "POST" | "PUT";
  readonly cuerpo?: unknown;
  /** Saltar la caché del navegador: lo público se guarda un rato y a veces hace falta lo vigente. */
  readonly sinCache?: boolean;
  /**
   * De qué persona es este pedido, aunque la pestaña no lo sepa: si la sesión ya es de otra, el servidor
   * no hace nada y responde «otra persona». Para lo que no se deshace o sale a su nombre.
   */
  readonly deLaCuenta?: string;
  /** Lo mismo con el negocio en que está la sesión: si ya es otro, responde «otro negocio». */
  readonly delNegocio?: string;
}

export interface OpcionesDeLaOperacion {
  readonly metodo?: "POST" | "PUT";
  readonly cuerpo?: Record<string, unknown>;
  /**
   * Lo que viaja con el pedido y no dice qué se pide, como el código de la app, que cambia cada 30 segundos. Si la
   * respuesta se perdió y se reintenta con otro código, es el mismo intento y conserva su número.
   */
  readonly aparte?: Record<string, unknown>;
  /** Como en OpcionesDelPedido. */
  readonly deLaCuenta?: string;
  /** Como en OpcionesDelPedido. */
  readonly delNegocio?: string;
}

export interface ClienteWeb {
  pedir<T>(ruta: string, opciones?: OpcionesDelPedido): Promise<Respuesta<T>>;
  /**
   * Una operación que escribe, con su número (op_id): repetirla no la hace dos veces.
   * `clave` dice qué operación es y sobre qué («retirar:<id>»): una pendiente por clave.
   */
  operar<T>(clave: string, ruta: string, opciones: OpcionesDeLaOperacion): Promise<Respuesta<T>>;
  /**
   * Ya se leyó en qué quedó lo de esa clave: su número no se usa más. Sin esto, hacer otra vez lo mismo más
   * tarde (invitar, cancelar e invitar a la misma hora) repetiría la respuesta de la primera sin hacer nada.
   */
  olvidarOperacion(clave: string): void;
  /** Al salir u olvidar la cuenta: no queda nada de ella en la memoria de la página. */
  olvidarOperaciones(): void;
  /** Sin respuesta, o un 5xx que no es del servidor (lo respondió el camino): no se sabe si se hizo. */
  quedoSinSaberse(r: Respuesta<unknown>): boolean;
  /**
   * Entrar con Google y volver a una página de la web. Si sale bien, el navegador
   * se va a Google y no vuelve de aquí; si no, devuelve la clave del error para decirlo.
   * Si Google falla, se vuelve a `siFalla`; sin ella, a la ruta de entrar.
   */
  entrarConGoogle(volverA: string, siFalla?: string): Promise<string>;
}

export function crearClienteWeb({
  claves,
  rutaDeEntrar,
  tope,
  pestana,
}: OpcionesDelCliente): ClienteWeb {
  /**
   * La última persona y el último negocio que se supieron (ver lo pendiente,
   * abajo), y a quién desmintió el servidor con «otra persona». La desmentida no
   * vuelve a ser la última mientras la pestaña siga diciendo que es ella.
   */
  let ultima: EnLaPestana | null = null;
  let desmentida: string | null = null;
  function laPestana(): EnLaPestana | null {
    const cual = pestana?.cual() ?? null;
    if (cual?.cuenta !== desmentida) desmentida = null;
    if (cual && desmentida === null) ultima = cual;
    return cual;
  }

  /** Los encabezados de la pestaña: la persona y su negocio, solo la persona si no eligió, o ninguno. */
  function deLaPestana(ruta: string): Record<string, string> {
    if (!pestana || ruta.startsWith("/api/auth/") || pestana.esPublica(ruta)) return {};
    const cual = laPestana();
    if (!cual) return {};
    const { cuenta, negocio } = pestana.encabezados;
    return {
      [cuenta]: cual.cuenta,
      ...(cual.negocio === null ? {} : { [negocio]: cual.negocio }),
    };
  }

  /** Por la clave y no por el 409: ese número también lo dan otros motivos. */
  function noCoincide(clave: string): NoCoincide | null {
    if (clave === pestana?.claves.otroNegocio) return "otro_negocio";
    if (clave === pestana?.claves.otraPersona) return "otra_persona";
    return null;
  }

  async function pedir<T>(
    ruta: string,
    { metodo = "GET", cuerpo, sinCache = false, deLaCuenta, delNegocio }: OpcionesDelPedido = {},
  ): Promise<Respuesta<T>> {
    let r: Response;
    const salioDe = laPestana();
    const vence = tope === undefined ? null : AbortSignal.timeout(tope);
    try {
      r = await fetch(ruta, {
        method: metodo,
        cache: sinCache ? "no-store" : "default",
        credentials: "same-origin",
        headers: {
          ...(cuerpo === undefined ? {} : { "content-type": "application/json" }),
          ...deLaPestana(ruta),
          ...(deLaCuenta !== undefined && pestana
            ? { [pestana.encabezados.cuenta]: deLaCuenta }
            : {}),
          ...(delNegocio !== undefined && pestana
            ? { [pestana.encabezados.negocio]: delNegocio }
            : {}),
        },
        body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
        signal: vence,
      });
    } catch {
      return { ok: false, estado: 0, clave: claves.sinRed };
    }
    let cortado = false;
    const datos: unknown = await r.json().catch(() => {
      cortado = vence?.aborted ?? false;
      return null;
    });
    // Empezó a responder y no terminó: no se sabe qué dijo.
    if (cortado) return { ok: false, estado: 0, clave: claves.sinRed };
    if (r.ok) return { ok: true, estado: r.status, datos: datos as T };
    const { clave, detalle } = (datos ?? {}) as { clave?: unknown; detalle?: unknown };
    const motivo = typeof clave === "string" ? noCoincide(clave) : null;
    if (motivo === "otra_persona" && salioDe) {
      desmentida = salioDe.cuenta;
      if (ultima?.cuenta === desmentida) ultima = null;
    }
    if (motivo) pestana?.alNoCoincidir(motivo);
    const sinClave = r.status === 429 ? (claves.demasiados ?? claves.algoFallo) : claves.algoFallo;
    return {
      ok: false,
      estado: r.status,
      clave: typeof clave === "string" ? clave : sinClave,
      ...(Array.isArray(detalle) ? { detalle: detalle.filter((d) => typeof d === "string") } : {}),
    };
  }

  function quedoSinSaberse(r: Respuesta<unknown>): boolean {
    return !r.ok && (r.estado === 0 || (r.estado >= 500 && r.clave === claves.algoFallo));
  }

  // El número se crea una vez por intento y se reusa hasta que el servidor
  // responde. Cualquier respuesta suya, buena o mala, lo renueva; una falla de red
  // o un 502 o 504 del camino no, porque el pedido pudo llegar y la respuesta
  // perderse: el reintento lleva el mismo número y el servidor no lo hace otra vez.
  //
  // Vive en la memoria de la página, no en un componente: sobrevive a salir y
  // volver a la pantalla, y a un cargador del enrutador que corre otra vez. Un
  // intento es el mismo pedido: si la persona cambió lo que envía, es otro
  // intento y lleva otro número (si el primero sí llegó, el servidor lo dice con
  // la versión o con «ya postuló»; nunca devuelve en silencio lo de antes).
  //
  // Lo pendiente es de una persona, y lo de un negocio, además, de ese negocio:
  // las dos cosas cambian sin recargar. Lo de la persona y lo público van sin
  // negocio: con él, cambiar de negocio antes de reintentar un mensaje suyo le
  // daba otro número y quedaba escrito dos veces.
  //
  // - Si la pestaña deja de saber quién es, sigue valiendo lo último que supo: casi
  //   siempre es la misma persona, y otro número lo haría dos veces. Ese número va
  //   prestado: si el servidor dice que no, puede ser porque ya no sabe en qué
  //   negocio está, y se conserva para cuando la pestaña vuelva a saberlo.
  // - Si el servidor dijo «otra persona», lo último ya no vale: quien reintenta sin
  //   que se sepa quién es no hereda el número. La anterior lo encuentra si vuelve.
  // - Lo que se intentó antes de saber quién es queda sin dueño, y es de la primera
  //   persona que lo reintenta.
  // - Si la persona cambió en otra pestaña mientras esta no sabía quién es, aquí no
  //   se nota: para eso está olvidarOperaciones.
  //
  // Y si el servidor respondió que la pestaña no coincide, no hizo nada y tampoco
  // se sabe si el intento anterior llegó: el número se conserva para reintentar.
  const pendientes = new Map<string, { readonly firma: string; readonly opId: string }>();
  const llave = (de: EnLaPestana | null, ruta: string, clave: string) =>
    JSON.stringify([de?.cuenta, pestana?.esDeUnNegocio(ruta) ? de?.negocio : null, clave]);

  async function operar<T>(
    clave: string,
    ruta: string,
    { metodo = "POST", cuerpo = {}, aparte, deLaCuenta, delNegocio }: OpcionesDeLaOperacion,
  ): Promise<Respuesta<T>> {
    const firma = JSON.stringify(cuerpo);
    const cual = laPestana();
    const suya = llave(cual ?? ultima, ruta, clave);
    const prestado = cual === null && ultima !== null;
    const sinDueno = llave(null, ruta, clave);
    const antes = pendientes.get(suya) ?? pendientes.get(sinDueno);
    pendientes.delete(sinDueno);
    const opId = antes?.firma === firma ? antes.opId : crypto.randomUUID();
    pendientes.set(suya, { firma, opId });
    const r = await pedir<T>(ruta, {
      metodo,
      cuerpo: { ...cuerpo, ...aparte, opId },
      ...(deLaCuenta === undefined ? {} : { deLaCuenta }),
      ...(delNegocio === undefined ? {} : { delNegocio }),
    });
    // Sin saber si se hizo, el número se guarda para reintentar.
    const seRespondio = r.ok || (!prestado && !quedoSinSaberse(r) && !noCoincide(r.clave));
    if (seRespondio) pendientes.delete(suya);
    return r;
  }

  // La de quien mira, en cualquiera de sus negocios, y la que quedó sin dueño: lo pendiente de otra persona sigue.
  function olvidarOperacion(clave: string) {
    const quien = (laPestana() ?? ultima)?.cuenta;
    for (const k of pendientes.keys()) {
      const [cuenta, , suClave] = JSON.parse(k) as [string | null, string | null, string];
      if (suClave === clave && (cuenta === null || cuenta === quien)) pendientes.delete(k);
    }
  }

  function olvidarOperaciones() {
    pendientes.clear();
    ultima = null;
  }

  async function entrarConGoogle(volverA: string, siFalla = rutaDeEntrar): Promise<string> {
    const r = await pedir<{ url?: unknown }>("/api/auth/sign-in/social", {
      metodo: "POST",
      cuerpo: {
        provider: "google",
        callbackURL: volverA,
        errorCallbackURL: siFalla,
        disableRedirect: true,
      },
    });
    if (r.ok && typeof r.datos?.url === "string") {
      window.location.assign(r.datos.url);
      return new Promise<string>(() => {});
    }
    // Sin red lo dice así; lo demás es nuestro, no de Google.
    return r.ok ? claves.algoFallo : r.clave;
  }

  return {
    pedir,
    operar,
    olvidarOperacion,
    olvidarOperaciones,
    entrarConGoogle,
    quedoSinSaberse,
  };
}
