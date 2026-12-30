// Las rutas de identidad: quién soy, abrir mi negocio, elegir el negocio
// activo, ver lo que el negocio activo sabe de sí, el segundo paso y los
// integrantes. Cada una, en una transacción que abre el portero; lo ajeno
// responde 404, nunca 403.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import type { Handler } from "hono";
import { CuentaActual } from "../contratos/cuenta.ts";
import type { ReglasDeIdentificadorPorPais } from "../contratos/identificador.ts";
import { AbrirNegocio, ElegirNegocio, MiNegocio, NegocioAbierto } from "../contratos/negocio.ts";
import { Problema } from "../contratos/problema.ts";
import { revisarIdentificador } from "../dominio/identificador.ts";
import type { Autenticacion } from "./autenticacion.ts";
import { seRepite } from "./fallos-de-la-base.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";
import { PREFIJO_DEL_REGISTRO, resumenDelFallo } from "./registro.ts";
import {
  type Fallo,
  falloDeIdentidad,
  NO_ENCONTRADO,
  rutasDeIntegrantes,
  SinMembresia,
} from "./rutas-de-integrantes.ts";
import { negociosDeLaCuenta } from "./rutas-de-la-sesion.ts";
import {
  cifrar,
  descifrar,
  direccionOtpauth,
  pasoDelCodigo,
  secretoNuevo,
} from "./segundo-paso.ts";
import { elUnico, lectorConSuNegocio } from "./unico-negocio.ts";

/**
 * Lo que la aplicación hace cuando una cuenta abre, elige o acepta entrar a un
 * negocio: en la misma transacción y con el negocio ya abierto. Se repite cada
 * vez que se elige, así que repetirlo no cambia nada. Nunca llama a un servicio
 * de fuera: la transacción quedaría abierta esperándolo. Si falla, no queda nada.
 */
export type AlEntrarAlNegocio = (tx: Transaccion) => Promise<void>;

export interface DependenciasDeIdentidad {
  readonly auth: Autenticacion;
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  /** Si falta, entrar a un negocio no hace nada más. */
  readonly alEntrarAlNegocio?: AlEntrarAlNegocio;
  /**
   * Falso donde un negocio no se abre desde la aplicación (el sistema: nace con
   * la invitación, RF-NEG-01): POST /api/negocios no existe. Si falta, verdadero.
   */
  readonly abreNegocios?: boolean;
  /**
   * Verdadero donde nadie elige su negocio en una pantalla (Talento): a la
   * sesión sin negocio se le pone, al leer la cuenta, el único donde trabaja;
   * con dos o más no se elige (plan de R16, decisión F). Vale también para la
   * sesión que nació antes de que abriera o aceptara uno en otro equipo. Lo que
   * pide un negocio antes de eso usa ese mismo, sin anotarlo. Si
   * falta, falso: el sistema muestra la lista y la persona elige.
   */
  readonly entraASuUnicoNegocio?: boolean;
  /**
   * De qué lado está la cuenta abierta, donde hay dos (Talento, RF-TAL-60). Lo
   * sabe la aplicación, no identidad: da la función de la base que lo dice, que
   * se llama en la misma consulta de la cuenta (cada página la pide), y cómo se
   * lee. Si falta, no se dice.
   */
  readonly ladoDeLaCuenta?: {
    readonly funcion: `${string}.${string}()`;
    readonly leer: (valor: unknown) => {
      readonly trabajaEnUnNegocio: boolean;
      readonly unaCuentaPorLado: boolean;
    };
  };
  /**
   * Lo que la aplicación deja en la transacción antes de aceptar una invitación:
   * la marca de lo que la persona leyó (RF-TAL-60). Para identidad es un texto
   * sin significado. Si falta, lo leído no se usa.
   */
  readonly antesDeAceptar?: (tx: Transaccion, enterado: string) => Promise<void>;
  /**
   * Lo que se responde si registrar un negocio o aceptar una invitación lo frena
   * una regla de la aplicación, o null si no es de ella. identidad no la conoce.
   */
  readonly falloDeLaAplicacion?: (
    e: unknown,
  ) => { readonly status: 409; readonly clave: string } | null;
  /**
   * La regla del identificador tributario de cada país (R29): abrir un negocio
   * la pasa antes de tocar la base y guarda el identificador ya limpio. Un país
   * sin regla no abre negocios. Si falta, ningún país tiene regla.
   */
  readonly identificadores?: ReglasDeIdentificadorPorPais;
  /** El origen de la aplicación: el enlace de una invitación lleva a su pantalla. */
  readonly origen: string;
  /** El segundo paso del equipo de Coddvisor: la llave que cifra los secretos y el nombre que ve la app de códigos. */
  readonly segundoPaso: {
    readonly llave: string;
    readonly emisor: string;
    /**
     * Verdadero donde la base cierra la sesión que mandó demasiados códigos
     * equivocados (Talento, RF-NEG-15): se le dice cuál fue. Si falta, falso: la
     * base del ERP todavía no lo hace, y su función no recibe la sesión.
     */
    readonly cierraLaSesionEquivocada?: boolean;
    /** El reloj, para las pruebas. */
    readonly ahora?: () => number;
  };
}

/**
 * Si entrar al único negocio se deja para el pedido siguiente: lo que identidad
 * conoce (CV090, la persona dejó de ser integrante) o un cruce con otra
 * operación. La cuenta responde igual, sin negocio. Lo demás sube a alFallar.
 */
export function entrarAlUnicoEsperaOtroPedido(e: unknown): boolean {
  return falloDeIdentidad(e) !== null || seRepite(e);
}

async function leerLaSesion(auth: Autenticacion, headers: Headers) {
  const s = await auth.api.getSession({ headers });
  if (!s) return null;
  const negocioActivo = (s.session as { negocioActivo?: string | null }).negocioActivo ?? null;
  return {
    cuenta: s.user.id,
    usuario: s.user,
    sesion: s.session.id,
    token: s.session.token,
    negocioActivo,
    entroCon: (s.session as { entroCon?: CuentaActual["entroCon"] }).entroCon ?? null,
  };
}
type Lectura = ReturnType<typeof leerLaSesion>;

/**
 * Lo leído en cada pedido, aparte por cada aplicación (su Better Auth). Cuelga
 * de los encabezados del pedido, que son un objeto suyo y de nadie más: nada
 * pasa a otro pedido ni a otra persona, y se va con él. Quien cambie el pedido
 * por otro (el tope del cuerpo lo hace si llega sin su largo) va antes de la
 * primera lectura.
 */
const leidas = new WeakMap<Autenticacion, WeakMap<Headers, Lectura>>();

/**
 * La sesión de Better Auth del pedido: la cuenta, el id de la sesión y el
 * negocio activo. Se lee una sola vez por pedido, aunque la aplicación tenga
 * varios lectores (plan de R24, decisión 5): lo que se comprobó y lo que se
 * guarda usan el mismo negocio, también si en otra pestaña cambió entretanto.
 * Una lectura que falló no se recuerda.
 */
export function lectorDeSesion(auth: Autenticacion) {
  return (headers: Headers): Lectura => {
    const deLaApp = leidas.get(auth) ?? new WeakMap<Headers, Lectura>();
    leidas.set(auth, deLaApp);
    const ya = deLaApp.get(headers);
    if (ya) return ya;
    const lectura = leerLaSesion(auth, headers);
    deLaApp.set(headers, lectura);
    lectura.catch(() => deLaApp.delete(headers));
    return lectura;
  };
}

/** Después de cambiar la sesión, lo leído antes en el mismo pedido ya no vale. */
const olvidarLoLeido = (auth: Autenticacion, headers: Headers) => leidas.get(auth)?.delete(headers);

/** Las rutas de Better Auth (/api/auth/*): entrar y salir cambian la sesión del pedido. */
export function atenderLaEntrada(auth: Autenticacion): Handler {
  return async (c) => {
    try {
      return await auth.handler(c.req.raw);
    } finally {
      olvidarLoLeido(auth, c.req.raw.headers);
    }
  };
}

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});

const PROBLEM_JSON = { "content-type": "application/problem+json" } as const;
/** Un problema tipado para la ruta: problem+json con su clave de texto. */
const cuerpoDeProblema = <S extends number>(
  status: S,
  clave: string,
  detalle?: readonly string[],
) => ({
  type: "about:blank",
  title: clave,
  status,
  clave,
  ...(detalle ? { detalle: [...detalle] } : {}),
});

const rutaCuenta = createRoute({
  method: "get",
  path: "/api/cuenta",
  responses: {
    200: json(CuentaActual, "La cuenta que entró"),
    401: problema("Sin sesión, o la cuenta ya no está activa"),
  },
});
const rutaAbrirNegocio = createRoute({
  method: "post",
  path: "/api/negocios",
  request: { body: { content: { "application/json": { schema: AbrirNegocio } }, required: true } },
  responses: {
    201: json(NegocioAbierto, "El negocio abierto, o el mismo si el op_id se repite"),
    400: problema("Datos inválidos"),
    401: problema("Sin sesión"),
    404: problema("La cuenta no está activa, o el negocio de ese op_id ya no es suyo"),
    409: problema(
      "Ese identificador tributario ya tiene un negocio activo en su país, la cuenta ya abrió los negocios de su tope, o lo frena una regla de la aplicación (lo dice la clave)",
    ),
    422: problema(
      "El identificador tributario no pasa la regla de su país (detalle: el campo), o el país no tiene regla",
    ),
    503: problema("Se cruzó con otra operación: se puede repetir con el mismo op_id"),
  },
});
const rutaElegirNegocio = createRoute({
  method: "post",
  path: "/api/sesion/negocio",
  request: { body: { content: { "application/json": { schema: ElegirNegocio } }, required: true } },
  responses: {
    200: json(ElegirNegocio, "El negocio activo de la sesión"),
    401: problema("Sin sesión"),
    404: problema("No es un negocio de la cuenta"),
    503: problema("Se cruzó con otra operación: se puede repetir"),
  },
});
const rutaMiNegocio = createRoute({
  method: "get",
  path: "/api/negocio",
  responses: {
    200: json(MiNegocio, "El negocio activo"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo vigente"),
  },
});

const SegundoPaso = z
  .object({
    /** sin_anotar: no tiene app; pendiente: la anotó y falta el primer código; activo: ya la usa. */
    situacion: z.enum(["sin_anotar", "pendiente", "activo"]),
  })
  .openapi("SegundoPaso");
const AppAnotada = z.object({ direccion: z.string() }).openapi("AppDeCodigosAnotada");
const DarCodigo = z.object({ codigo: z.string().regex(/^\d{6}$/) }).openapi("CodigoDelSegundoPaso");

/**
 * Las tres rutas del segundo paso, con su prefijo: /api/equipo para el equipo
 * de Coddvisor (403 a quien no es del equipo) y /api/cuenta para cualquier
 * cuenta, que lo usa para lo que da acceso en un negocio (RF-TAL-18).
 */
function rutasDelSegundoPaso(prefijo: "/api/equipo" | "/api/cuenta", quien: string) {
  return {
    ver: createRoute({
      method: "get",
      path: `${prefijo}/segundo-paso`,
      responses: {
        200: json(SegundoPaso, `La app de códigos de ${quien}`),
        401: problema("Sin sesión"),
        403: problema("No es del equipo de Coddvisor"),
      },
    }),
    anotar: createRoute({
      method: "post",
      path: `${prefijo}/segundo-paso/app`,
      responses: {
        201: json(
          AppAnotada,
          "La dirección para la app de códigos; se confirma con el primer código",
        ),
        401: problema("Sin sesión"),
        403: problema("No es del equipo de Coddvisor"),
        409: problema("Ya tiene su app de códigos"),
        429: problema("La app de códigos está bloqueada un rato por códigos equivocados"),
      },
    }),
    dar: createRoute({
      method: "post",
      path: `${prefijo}/segundo-paso`,
      request: { body: { content: { "application/json": { schema: DarCodigo } }, required: true } },
      responses: {
        204: { description: "El segundo paso quedó dado en esta sesión" },
        400: problema("El código no corresponde o ya se usó"),
        429: problema("Demasiados códigos equivocados: la app de códigos está bloqueada un rato"),
        401: problema("Sin sesión"),
        403: problema("No es del equipo de Coddvisor"),
      },
    }),
  };
}

/** Las puertas de la base de cada juego de rutas: las del equipo frenan a quien no es del equipo. */
const PUERTAS_DEL_SEGUNDO_PASO = {
  "/api/equipo": {
    ver: "identidad.segundo_paso_de_la_cuenta",
    anotar: "identidad.anotar_segundo_paso",
    dar: "identidad.dar_segundo_paso",
    equivocado: "identidad.codigo_equivocado",
  },
  "/api/cuenta": {
    ver: "identidad.mi_segundo_paso",
    anotar: "identidad.anotar_mi_segundo_paso",
    dar: "identidad.dar_mi_segundo_paso",
    equivocado: "identidad.mi_codigo_equivocado",
  },
} as const;

export function rutasDeIdentidad(d: DependenciasDeIdentidad) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success) return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
      return undefined;
    },
  });

  const leer = lectorDeSesion(d.auth);
  /** La sesión de Better Auth del pedido, o null. */
  const sesion = async (headers: Headers) => {
    const s = await leer(headers);
    return s ? { ...s, cuenta: s.usuario } : null;
  };
  /** La sesión para lo que pide un negocio: en Talento, con el único de la persona. */
  const leerConNegocio = d.entraASuUnicoNegocio ? lectorConSuNegocio({ ...d, leer }) : leer;
  /** Abre el negocio y corre lo de la aplicación. Falso si la cuenta no es integrante. */
  const entrar = async (tx: Transaccion, cuenta: string, negocio: string): Promise<boolean> => {
    if (!(await d.portero.abrirNegocio(tx, cuenta, negocio))) return false;
    await d.alEntrarAlNegocio?.(tx);
    return true;
  };
  const anotarNegocioActivo = async (headers: Headers, token: string, negocioActivo: string) => {
    const contexto = await d.auth.$context;
    try {
      await contexto.internalAdapter.updateSession(token, { negocioActivo });
    } finally {
      olvidarLoLeido(d.auth, headers);
    }
  };

  /**
   * Anota el negocio solo si la sesión sigue sin ninguno, y dice con cuál
   * quedó: lo que la persona haya elegido mientras tanto no se pisa.
   */
  const anotarSiSigueSinNegocio = async (
    token: string,
    negocio: string,
  ): Promise<string | null> => {
    const { adapter } = await d.auth.$context;
    const escritas = await adapter.updateMany({
      model: "session",
      where: [
        { field: "token", value: token },
        { field: "negocioActivo", value: null },
      ],
      update: { negocioActivo: negocio },
    });
    if (escritas) return negocio;
    const [fila] = await adapter.findMany<{ negocioActivo: string | null }>({
      model: "session",
      where: [{ field: "token", value: token }],
    });
    return fila?.negocioActivo ?? null;
  };
  /**
   * Entra al único negocio de la cuenta y lo anota en su sesión. Es la única
   * lectura que escribe (un GET no pasa por la comprobación de origen): solo
   * llena una sesión vacía con un negocio de la propia persona. Si no pudo, la
   * cuenta responde igual, sin negocio, y dice por qué: si se cruzó con otra
   * operación, sigue siendo integrante y el pedido siguiente lo intenta otra
   * vez; si le dieron de baja desde que se leyó la lista, ya no lo es.
   */
  const entrarAlUnico = async (
    headers: Headers,
    token: string,
    cuenta: string,
    negocio: string,
  ): Promise<{ negocioActivo: string | null; trabajaEnAlguno: boolean }> => {
    try {
      if (!(await d.base.enTransaccion((tx) => entrar(tx, cuenta, negocio))))
        throw new SinMembresia();
      return {
        negocioActivo: await anotarSiSigueSinNegocio(token, negocio),
        trabajaEnAlguno: true,
      };
    } catch (e) {
      // La cuenta responde igual, sin negocio, pero la base lenta queda
      // anotada como cualquier otra falla: si no, quien cuenta las fallas por
      // el registro no la vería.
      if (seRepite(e))
        console.warn(`${PREFIJO_DEL_REGISTRO} entrar al único negocio: ${resumenDelFallo(e)}`);
      if (!entrarAlUnicoEsperaOtroPedido(e)) throw e;
      return {
        negocioActivo: null,
        trabajaEnAlguno: (e as { code?: unknown }).code !== "CV090",
      };
    } finally {
      olvidarLoLeido(d.auth, headers);
    }
  };

  app.openapi(rutaCuenta, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    // Lo propio de una persona pasa por el portero: una cuenta eliminada o
    // suspendida no ve nada, aunque su sesión siga viva.
    const abierta = await d.base.enTransaccion(async (tx) => {
      if (!(await d.portero.abrirPersona(tx, s.cuenta.id))) return null;
      const [fila] = await tx.consultar<{ partes: string[]; lado?: unknown }>(
        `select identidad.mis_partes_del_equipo() as partes${d.ladoDeLaCuenta ? `, ${d.ladoDeLaCuenta.funcion} as lado` : ""}`,
      );
      const falta = d.entraASuUnicoNegocio && s.negocioActivo === null;
      return {
        partesDelEquipo: fila?.partes ?? [],
        negocios: falta ? await negociosDeLaCuenta(tx) : [],
        lado: d.ladoDeLaCuenta?.leer(fila?.lado),
      };
    });
    if (!abierta)
      return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const unico = elUnico(abierta.negocios);
    const { negocioActivo, trabajaEnAlguno } = unico
      ? await entrarAlUnico(c.req.raw.headers, s.token, s.cuenta.id, unico)
      : { negocioActivo: s.negocioActivo, trabajaEnAlguno: abierta.negocios.length > 0 };
    return c.json(
      {
        id: s.cuenta.id,
        nombre: s.cuenta.name,
        correo: s.cuenta.email,
        negocioActivo,
        entroCon: s.entroCon,
        // También si iba a entrar al único y se cruzó con otra operación: quien
        // trabaja en alguno nunca se queda como si no tuviera ninguno (R24).
        ...(d.entraASuUnicoNegocio
          ? { negocioPorElegir: negocioActivo === null && trabajaEnAlguno }
          : {}),
        ...abierta.lado,
        partesDelEquipo: abierta.partesDelEquipo,
      },
      200,
    );
  });

  if (d.abreNegocios !== false)
    app.openapi(rutaAbrirNegocio, async (c) => {
      const s = await sesion(c.req.raw.headers);
      if (!s)
        return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
      const escrito = c.req.valid("json");
      // R29: el identificador se revisa con la regla de su país antes de abrir
      // ninguna transacción, sin consultar a nadie, y se guarda ya limpio.
      const revision = revisarIdentificador(
        d.identificadores ?? {},
        escrito.empresa.paisCodigo,
        escrito.empresa.identificadorTributario,
      );
      if (!revision.pasa)
        return revision.motivo === "pais_sin_regla"
          ? c.json(
              cuerpoDeProblema(422, "identidad.errores.pais_sin_regla_de_identificador"),
              422,
              PROBLEM_JSON,
            )
          : c.json(
              cuerpoDeProblema(422, "identidad.errores.ruc_mal_escrito", ["ruc"]),
              422,
              PROBLEM_JSON,
            );
      const pedido = {
        ...escrito,
        empresa: { ...escrito.empresa, identificadorTributario: revision.identificador },
      };
      type Resultado =
        | { negocioId: string }
        | { estado: 400 | 404 | 409 | 503 }
        | { estado: "tope" }
        | { estado: "de_la_aplicacion"; clave: string };
      const resultado: Resultado = await d.base
        .enTransaccion(async (tx): Promise<Resultado> => {
          if (!(await d.portero.abrirPersona(tx, s.cuenta.id))) return { estado: 404 };
          const [fila] = await tx.consultar<{ negocio: string }>(
            "select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, $8, $9) as negocio",
            [
              pedido.opId,
              pedido.nombre,
              pedido.empresa.identificadorTributario,
              pedido.empresa.paisCodigo,
              pedido.local.nombre,
              pedido.local.direccion,
              pedido.local.distrito,
              pedido.local.divisionTerritorial ?? null,
              pedido.local.zonaHoraria,
            ],
          );
          if (!fila) return { estado: 404 };
          // Se lanza, y no se responde, para que no quede un negocio sin lo suyo.
          if (!(await entrar(tx, s.cuenta.id, fila.negocio))) throw new SinMembresia();
          return { negocioId: fila.negocio };
        })
        .catch((e: unknown): Resultado => {
          // CV037: el op_id es de un negocio donde la cuenta ya no es integrante
          // activa: 404, como lo ajeno. CV038: la zona horaria no existe: 400.
          // CV073: la cuenta se olvidó mientras se abría el negocio: 404, como
          // una cuenta que el portero ya no abre.
          const codigo = (e as { code?: unknown }).code;
          // CV090: dejó de ser integrante mientras se abría: 404. Un candado que no
          // se soltó a tiempo es 503 y se repite con el mismo op_id.
          if (codigo === "CV037" || codigo === "CV073" || codigo === "CV090")
            return { estado: 404 };
          if (codigo === "CV038") return { estado: 400 };
          // CV113: la cuenta ya abrió los negocios de su tope (RF-TAL-02).
          if (codigo === "CV113") return { estado: "tope" };
          // CV192: el distrito no está en la lista de su país. Como la zona horaria: 400.
          if (codigo === "CV192") return { estado: 400 };
          const suyo = d.falloDeLaAplicacion?.(e);
          if (suyo) return { estado: "de_la_aplicacion", clave: suyo.clave };
          // CV095: un RUC, un negocio. Otra cuenta ya tiene un negocio activo con
          // ese identificador en el país: 409, sin decir de quién es.
          if (codigo === "CV095") return { estado: 409 };
          // Mientras se aplica la migración que trae el índice, una apertura que
          // ya había entrado a la versión anterior de la puerta choca con el
          // índice sin pasar por CV095: es lo mismo, 409.
          if (
            codigo === "23505" &&
            (e as { constraint_name?: unknown }).constraint_name ===
              "empresa_un_negocio_por_identificador"
          )
            return { estado: 409 };
          // Lo propio de identidad que se repite (CV041, CV055). Los cinco fallos
          // de la base suben a alFallar, que responde el mismo 503 y lo anota.
          if (falloDeIdentidad(e)?.status === 503) return { estado: 503 };
          throw e;
        });
      if ("estado" in resultado) {
        if (resultado.estado === "de_la_aplicacion")
          return c.json(cuerpoDeProblema(409, resultado.clave), 409, PROBLEM_JSON);
        if (resultado.estado === "tope")
          return c.json(
            cuerpoDeProblema(409, "identidad.errores.tope_de_negocios"),
            409,
            PROBLEM_JSON,
          );
        if (resultado.estado === 503)
          return c.json(
            cuerpoDeProblema(503, "identidad.errores.intente_de_nuevo"),
            503,
            PROBLEM_JSON,
          );
        if (resultado.estado === 400)
          return c.json(
            cuerpoDeProblema(400, "identidad.errores.datos_invalidos"),
            400,
            PROBLEM_JSON,
          );
        if (resultado.estado === 409)
          return c.json(
            cuerpoDeProblema(409, "identidad.errores.identificador_con_otro_negocio"),
            409,
            PROBLEM_JSON,
          );
        return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
      }
      const { negocioId } = resultado;
      await anotarNegocioActivo(c.req.raw.headers, s.token, negocioId);
      return c.json({ negocioId }, 201);
    });

  app.openapi(rutaElegirNegocio, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const { negocioId } = c.req.valid("json");
    const fallo = await d.base
      .enTransaccion(
        async (tx): Promise<Fallo | null> =>
          (await entrar(tx, s.cuenta.id, negocioId)) ? null : NO_ENCONTRADO,
      )
      .catch((e: unknown): Fallo => {
        const conocido = falloDeIdentidad(e);
        if (conocido) return conocido;
        throw e;
      });
    if (fallo) return respuestaDeProblema(fallo.status, fallo.clave, fallo.detalle) as never;
    await anotarNegocioActivo(c.req.raw.headers, s.token, negocioId);
    return c.json({ negocioId }, 200);
  });

  app.openapi(rutaMiNegocio, async (c) => {
    const s = await leerConNegocio(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const negocioActivo = s.negocioActivo;
    if (!negocioActivo)
      return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    const negocio = await d.base.enTransaccion(async (tx) => {
      if (!(await d.portero.abrirNegocio(tx, s.cuenta, negocioActivo))) return null;
      const [t] = await tx.consultar<{ id: string; nombre: string }>(
        "select id, nombre from nucleo.tenant where estado = 'activo'",
      );
      // El número, solo a quien administra todo el negocio: el de una persona natural
      // lleva su DNI, y no sale de aquí hacia quien solo trabaja en él (RF-TAL-04).
      const [e] = await tx.consultar<{
        identificador_tributario: string | null;
        pais_codigo: string;
      }>(
        `select case when identidad.administra_el_negocio() then identificador_tributario end as identificador_tributario,
                pais_codigo
           from nucleo.empresa where estado = 'activo' order by creado_en limit 1`,
      );
      const locales = await tx.consultar<{
        id: string;
        nombre: string;
        direccion: string;
        distrito: string | null;
      }>(
        "select id, nombre, direccion, distrito from nucleo.establecimiento where estado = 'activo' order by creado_en, id limit 100",
      );
      if (!t || !e) return null;
      return {
        id: t.id,
        nombre: t.nombre,
        empresa: { identificadorTributario: e.identificador_tributario, paisCodigo: e.pais_codigo },
        locales,
      };
    });
    if (!negocio)
      return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    return c.json(negocio, 200);
  });

  // -------------------------------------------------------------------------
  // El segundo paso del equipo de Coddvisor.
  // -------------------------------------------------------------------------
  const ahora = d.segundoPaso.ahora ?? Date.now;
  const NO_ES_DEL_EQUIPO = "identidad.errores.no_es_del_equipo";
  type DelEquipo<T> =
    | { ok: T }
    /** La clave, si no es la de siempre para ese estado. */
    | { estado: 400 | 401 | 403 | 409 | 429; clave?: string };
  const comoPersona = async <T>(
    headers: Headers,
    fn: (
      tx: Transaccion,
      s: NonNullable<Awaited<ReturnType<typeof leer>>>,
    ) => Promise<DelEquipo<T>>,
  ): Promise<DelEquipo<T>> => {
    const s = await leer(headers);
    if (!s) return { estado: 401 };
    return d.base
      .enTransaccion(async (tx): Promise<DelEquipo<T>> => {
        if (!(await d.portero.abrirPersona(tx, s.cuenta))) return { estado: 401 };
        return fn(tx, s);
      })
      .catch((e: unknown): DelEquipo<T> => {
        const codigo = (e as { code?: unknown }).code;
        if (codigo === "CV052") return { estado: 403 };
        if (codigo === "CV053") return { estado: 409 };
        if (codigo === "CV056") return { estado: 429 };
        throw e;
      });
  };
  const fallo = (estado: 400 | 401 | 403 | 409 | 429, propia?: string) => {
    const clave =
      propia !== undefined
        ? propia
        : estado === 429
          ? "identidad.errores.demasiados_codigos"
          : estado === 401
            ? "identidad.errores.sin_sesion"
            : estado === 403
              ? NO_ES_DEL_EQUIPO
              : estado === 409
                ? "identidad.errores.app_ya_anotada"
                : "identidad.errores.codigo_no_vale";
    return respuestaDeProblema(estado, clave);
  };
  type FilaSegundoPaso = {
    situacion: "sin_anotar" | "pendiente" | "activo";
    secreto_cifrado: string | null;
    ultimo_paso: string | null;
    bloqueada: boolean;
  };
  for (const [prefijo, quien] of [
    ["/api/equipo", "la persona del equipo"],
    ["/api/cuenta", "la cuenta"],
  ] as const) {
    const rutas = rutasDelSegundoPaso(prefijo, quien);
    const puerta = PUERTAS_DEL_SEGUNDO_PASO[prefijo];
    const leerApp = async (tx: Transaccion) => {
      const [f] = await tx.consultar<FilaSegundoPaso>(
        `select situacion, secreto_cifrado, ultimo_paso::text, bloqueada from ${puerta.ver}()`,
      );
      return (
        f ?? {
          situacion: "sin_anotar" as const,
          secreto_cifrado: null,
          ultimo_paso: null,
          bloqueada: false,
        }
      );
    };

    app.openapi(rutas.ver, async (c) => {
      const r = await comoPersona(c.req.raw.headers, async (tx) => ({
        ok: (await leerApp(tx)).situacion,
      }));
      if ("estado" in r) return fallo(r.estado) as never;
      return c.json({ situacion: r.ok }, 200);
    });

    app.openapi(rutas.anotar, async (c) => {
      const r = await comoPersona(c.req.raw.headers, async (tx, s) => {
        const secreto = secretoNuevo();
        await tx.consultar(`select ${puerta.anotar}($1)`, [
          cifrar(secreto, d.segundoPaso.llave, s.cuenta),
        ]);
        return { ok: direccionOtpauth(secreto, d.segundoPaso.emisor, s.usuario.email) };
      });
      if ("estado" in r) return fallo(r.estado) as never;
      return c.json({ direccion: r.ok }, 201);
    });

    app.openapi(rutas.dar, async (c) => {
      const { codigo } = c.req.valid("json");
      const r = await comoPersona(c.req.raw.headers, async (tx, s) => {
        // El candado de la app, antes de leerla: el código se revisa con la app
        // que se anota. Sin él, otra sesión la reemplazaría entre las dos cosas y
        // un código de la app vieja confirmaría la nueva (RF-NEG-15).
        await tx.consultar(
          "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || $1, 0))",
          [s.cuenta],
        );
        const app_ = await leerApp(tx);
        if (app_.situacion === "sin_anotar" || app_.secreto_cifrado === null)
          return { estado: 400 };
        if (app_.bloqueada) return { estado: 429 };
        const secreto = descifrar(app_.secreto_cifrado, d.segundoPaso.llave, s.cuenta);
        const paso = pasoDelCodigo(secreto, codigo, ahora(), Number(app_.ultimo_paso ?? 0));
        if (paso === null) {
          // Cada código equivocado se cuenta; al llegar al tope, la app se bloquea un
          // rato y, en Talento, se cierra la sesión que los mandó.
          const [b] = await (d.segundoPaso.cierraLaSesionEquivocada
            ? tx.consultar<{ bloqueada: boolean }>(`select ${puerta.equivocado}($1) as bloqueada`, [
                s.sesion,
              ])
            : tx.consultar<{ bloqueada: boolean }>(`select ${puerta.equivocado}() as bloqueada`));
          if (!b?.bloqueada) return { estado: 400 };
          return d.segundoPaso.cierraLaSesionEquivocada
            ? { estado: 429, clave: "identidad.errores.sesion_cerrada_por_codigos" }
            : { estado: 429 };
        }
        await tx.consultar(`select ${puerta.dar}($1, $2)`, [s.sesion, paso]);
        return { ok: true };
      });
      if ("estado" in r) return fallo(r.estado === 409 ? 400 : r.estado, r.clave) as never;
      return c.body(null, 204);
    });
  }

  app.route(
    "/",
    rutasDeIntegrantes({
      base: d.base,
      portero: d.portero,
      origen: d.origen,
      sesion: leer,
      sesionConNegocio: leerConNegocio,
      anotarNegocioActivo,
      entrar,
      antesDeAceptar: d.antesDeAceptar,
      falloDeLaAplicacion: d.falloDeLaAplicacion,
    }),
  );

  return app;
}
