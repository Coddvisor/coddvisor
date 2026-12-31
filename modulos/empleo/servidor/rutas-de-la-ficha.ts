// La ficha del negocio (RF-TAL-54, R46): «Mi negocio» la lee, la guarda y cancela lo
// que espera; el equipo de Coddvisor lee el nombre o la frase nuevos y decide. Quién
// puede qué y qué espera lo decide la base; aquí se decide quién recibe el RUC.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CambioDeFicha,
  CambioDeFichaResuelto,
  CancelarCambioDeFicha,
  type ComoResponde,
  FichaDelNegocio,
  GuardarFicha,
  ResolverCambioDeFicha,
} from "../contratos/ficha-del-negocio.ts";
import type { EsDePersonaNatural, SituacionDelIdentificador } from "../contratos/puertos.ts";
import { ConId, crearContextos, cuerpo, fecha, json, problema } from "./comun.ts";
import { conOtraClave, datoDeLaFicha, FalloEnLaTransaccion, respuesta } from "./problema.ts";
import type { Transaccion } from "./puertas.ts";

/** Lo que la base dice de un aviso, dicho de la ficha. */
const DE_LA_FICHA = {
  "talento.errores.no_encontrado": "identidad.errores.no_encontrado",
  "talento.errores.sin_permiso": "identidad.errores.sin_permiso",
  "talento.errores.aviso_cambio": "talento.errores.ficha.cambio",
  // El mismo número con otros datos, o uno de antes de guardar otra vez: hay que leer lo de ahora.
  "talento.errores.operacion_repetida": "talento.errores.ficha.cambio",
  "talento.errores.caso_resuelto": "talento.errores.ficha.ya_resuelto",
  "talento.errores.publicar_no_disponible": "talento.errores.ficha.no_disponible",
  "talento.errores.postular_no_disponible": "talento.errores.ficha.no_disponible",
} as const;
/** Los del cambio en manos del equipo, que no es un aviso. */
const DEL_CAMBIO = {
  "talento.errores.no_encontrado": "talento.errores.ficha.cambio_no_encontrado",
  "talento.errores.caso_resuelto": "talento.errores.ficha.cambio_no_encontrado",
} as const;
const PRIVADO = { "cache-control": "private, no-store" } as const;

const rutaLeer = createRoute({
  method: "get",
  path: "/api/talento/negocio/ficha",
  responses: {
    200: json(FichaDelNegocio, "La ficha del negocio activo, para cualquiera de sus integrantes"),
    403: problema("Sin sesión"),
    404: problema("Sin un negocio activo, o ya no es parte de él"),
  },
});
const rutaGuardar = createRoute({
  method: "put",
  path: "/api/talento/negocio/ficha",
  request: cuerpo(GuardarFicha),
  responses: {
    200: json(FichaDelNegocio, "La ficha como quedó, con lo que espera al equipo"),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión, o no administra todo el negocio"),
    404: problema("Sin un negocio activo, o ya no es parte de él"),
    409: problema("La ficha cambió desde que se abrió"),
    422: problema("Un dato no sirve: el detalle dice su campo"),
    503: problema("El país no tiene su política o su zona horaria"),
  },
});
const rutaCancelar = createRoute({
  method: "post",
  path: "/api/talento/negocio/ficha/cambios/{id}/cancelar",
  request: { params: ConId, ...cuerpo(CancelarCambioDeFicha) },
  responses: {
    200: json(FichaDelNegocio, "La ficha como quedó, sin nada en espera"),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión, o no administra todo el negocio"),
    404: problema("Ese cambio no es de este negocio"),
    409: problema("El equipo ya lo resolvió, o la ficha cambió desde que se vio"),
  },
});
const NO_ESTA = "No existe o ya no espera, o no es del equipo, sin segundo paso o no es de su rol";
const rutaCambio = createRoute({
  method: "get",
  path: "/api/equipo/talento/cambios-de-ficha/{id}",
  request: { params: ConId },
  responses: {
    200: json(CambioDeFicha, "Lo de antes y lo nuevo. La lectura queda anotada"),
    403: problema("Sin sesión"),
    404: problema(NO_ESTA),
  },
});
const rutaResolver = createRoute({
  method: "post",
  path: "/api/equipo/talento/cambios-de-ficha/{id}/resolver",
  request: { params: ConId, ...cuerpo(ResolverCambioDeFicha) },
  responses: {
    200: json(CambioDeFichaResuelto, "Resuelto. Queda anotado quién"),
    400: problema("Un motivo que no es de la lista"),
    403: problema("Sin sesión"),
    404: problema(NO_ESTA),
    409: problema("El negocio lo cambió desde que se leyó, o ya no espera"),
  },
});

/** La ficha como la da empleo.mi_ficha: siempre con el identificador, que aquí se filtra. */
interface FichaDeLaBase extends Omit<FichaDelNegocio, "ruc" | "comoResponde" | "medicion"> {
  identificadorTributario: string;
  paisCodigo: string;
  razonSocial: string | null;
  situacionDelRuc: SituacionDelIdentificador | null;
  /** null si el RUC todavía no se consultó. */
  esDePersona: boolean | null;
}

/** Lo que da empleo.mi_respuesta. La cifra completa es para Inicio (RF-TAL-58): aquí no se entrega. */
interface RespuestaDeLaBase {
  publica: ComoResponde | null;
  minimoDePersonas: number;
  diasParaResponder: number;
}
/** De un negocio de una persona, solo «Responde rápido»; si no la gana, nada (RF-TAL-04). */
const soloLaEtiqueta = (r: ComoResponde | null): ComoResponde | null =>
  r?.rapido ? { porcentaje: null, dias: null, rapido: true } : null;

export function rutasDeLaFicha(
  d: Parameters<typeof crearContextos>[0] & { readonly esDePersonaNatural?: EsDePersonaNatural },
) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conNegocio, conEquipo } = crearContextos(d);

  const leer = async (tx: Transaccion): Promise<FichaDelNegocio> => {
    const [f] = await tx.consultar<{ ficha: FichaDeLaBase }>("select empleo.mi_ficha() as ficha");
    if (!f?.ficha) throw new Error("empleo.mi_ficha no devolvió la ficha");
    const [r] = await tx.consultar<{ respuesta: RespuestaDeLaBase }>(
      "select empleo.mi_respuesta() as respuesta",
    );
    if (!r?.respuesta) throw new Error("empleo.mi_respuesta no devolvió con qué se mide");
    const { publica, minimoDePersonas, diasParaResponder } = r.respuesta;
    const {
      identificadorTributario,
      paisCodigo,
      razonSocial,
      situacionDelRuc,
      esDePersona: segunLaConsulta,
      ...ficha
    } = f.ficha;
    // La consulta y la regla del país: basta que una diga que es de una persona.
    // Sin la regla conectada, también: mostrar menos es lo seguro.
    const esDePersona =
      segunLaConsulta === true ||
      (d.esDePersonaNatural?.(paisCodigo, identificadorTributario) ?? true);
    // A quien no administra, solo el de una empresa ya consultada (plan de R46, decisión 6).
    const loVe = ficha.puedeCambiar || (segunLaConsulta === false && !esDePersona);
    return {
      ...ficha,
      frase: esDePersona ? null : ficha.frase,
      // Lo que espera, o no se aprobó, solo a quien puede cancelarlo o escribir otro: a los demás les
      // diría un nombre que todavía no vale.
      enEspera:
        ficha.puedeCambiar && ficha.enEspera
          ? { ...ficha.enEspera, desde: new Date(ficha.enEspera.desde).toISOString() }
          : null,
      noAprobado: ficha.puedeCambiar ? ficha.noAprobado : null,
      ruc: {
        numero: loVe ? identificadorTributario : null,
        razonSocial: esDePersona ? null : razonSocial,
        situacion: situacionDelRuc,
        esDePersona,
      },
      // Lo mismo que lee el público, letra por letra: es lo que muestra la vista previa. Con la regla del país, como la frase.
      comoResponde: esDePersona ? soloLaEtiqueta(publica) : publica,
      medicion: { minimoDePersonas, diasParaResponder },
    };
  };

  app.openapi(rutaLeer, async (c) => {
    const r = await conNegocio(c.req.raw.headers, leer);
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DE_LA_FICHA)) as never;
    return c.json(r.ok, 200, PRIVADO);
  });

  app.openapi(rutaGuardar, async (c) => {
    const p = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      await tx.consultar("select empleo.guardar_ficha($1, $2, $3, $4, $5, $6, $7)", [
        p.opId,
        p.version,
        p.nombre,
        p.giro,
        p.desdeAnio,
        p.tamano,
        p.frase,
      ]);
      const ficha = await leer(tx);
      // La base solo sabe de quién es un RUC ya consultado; la regla del país, siempre.
      // Va después de guardar, que revisa primero quién es: lanzarlo deshace todo.
      if (ficha.ruc.esDePersona && (p.frase ?? "").trim() !== "")
        throw new FalloEnLaTransaccion(datoDeLaFicha(["frase", "persona"]));
      return ficha;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DE_LA_FICHA)) as never;
    return c.json(r.ok, 200, PRIVADO);
  });

  app.openapi(rutaCancelar, async (c) => {
    const { id } = c.req.valid("param");
    const { opId, version } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      await tx.consultar("select empleo.cancelar_cambio_de_ficha($1, $2, $3)", [opId, id, version]);
      return leer(tx);
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DE_LA_FICHA)) as never;
    return c.json(r.ok, 200, PRIVADO);
  });

  app.openapi(rutaCambio, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ c: CambioDeFicha }>(
        "select empleo.leer_cambio_de_ficha($1) as c",
        [id],
      );
      if (!f?.c) throw new Error("empleo.leer_cambio_de_ficha no devolvió el cambio");
      return f.c;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DEL_CAMBIO)) as never;
    return c.json(
      {
        ...r.ok,
        entroEn: new Date(r.ok.entroEn).toISOString(),
        empresa: r.ok.empresa && { ...r.ok.empresa, miradaEn: fecha(r.ok.empresa.miradaEn) },
      },
      200,
      PRIVADO,
    );
  });

  app.openapi(rutaResolver, async (c) => {
    const { id } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ situacion: CambioDeFichaResuelto["situacion"] }>(
        "select empleo.resolver_cambio_de_ficha($1, $2, $3, $4) as situacion",
        [id, p.version, p.decision === "aprobar", p.decision === "no_aprobar" ? p.motivo : null],
      );
      if (!f) throw new Error("empleo.resolver_cambio_de_ficha no devolvió la situación");
      return f.situacion;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DEL_CAMBIO)) as never;
    return c.json({ id, situacion: r.ok }, 200, PRIVADO);
  });

  return app;
}
