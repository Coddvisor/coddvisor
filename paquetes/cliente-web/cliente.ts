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
}

export interface OpcionesDelCliente {
  readonly claves: ClavesDeError;
  /** La página a la que vuelve Google cuando la entrada falla (con ?error=). */
  readonly rutaDeEntrar: string;
}

export interface OpcionesDelPedido {
  readonly metodo?: "GET" | "POST" | "PUT";
  readonly cuerpo?: unknown;
  /** Saltar la caché del navegador: lo público se guarda un rato y a veces hace falta lo vigente. */
  readonly sinCache?: boolean;
}

export interface OpcionesDeLaOperacion {
  readonly metodo?: "POST" | "PUT";
  readonly cuerpo?: Record<string, unknown>;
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

export function crearClienteWeb({ claves, rutaDeEntrar }: OpcionesDelCliente): ClienteWeb {
  async function pedir<T>(
    ruta: string,
    { metodo = "GET", cuerpo, sinCache = false }: OpcionesDelPedido = {},
  ): Promise<Respuesta<T>> {
    let r: Response;
    try {
      r = await fetch(ruta, {
        method: metodo,
        cache: sinCache ? "no-store" : "default",
        credentials: "same-origin",
        headers: cuerpo === undefined ? {} : { "content-type": "application/json" },
        body: cuerpo === undefined ? null : JSON.stringify(cuerpo),
      });
    } catch {
      return { ok: false, estado: 0, clave: claves.sinRed };
    }
    const datos: unknown = await r.json().catch(() => null);
    if (r.ok) return { ok: true, estado: r.status, datos: datos as T };
    const { clave, detalle } = (datos ?? {}) as { clave?: unknown; detalle?: unknown };
    return {
      ok: false,
      estado: r.status,
      clave: typeof clave === "string" ? clave : claves.algoFallo,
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
  const pendientes = new Map<string, { readonly firma: string; readonly opId: string }>();

  async function operar<T>(
    clave: string,
    ruta: string,
    { metodo = "POST", cuerpo = {} }: OpcionesDeLaOperacion,
  ): Promise<Respuesta<T>> {
    const firma = JSON.stringify(cuerpo);
    const antes = pendientes.get(clave);
    const opId = antes?.firma === firma ? antes.opId : crypto.randomUUID();
    pendientes.set(clave, { firma, opId });
    const r = await pedir<T>(ruta, { metodo, cuerpo: { ...cuerpo, opId } });
    // Sin saber si se hizo, el número se guarda para reintentar.
    if (!quedoSinSaberse(r)) pendientes.delete(clave);
    return r;
  }

  function olvidarOperacion(clave: string) {
    pendientes.delete(clave);
  }

  function olvidarOperaciones() {
    pendientes.clear();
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
