// La ficha del negocio (RF-TAL-54, R46): «Mi negocio» la lee, la guarda y cancela lo
// que espera; el equipo de Coddvisor lee el nombre o la frase nuevos y decide. Quién
// puede qué y qué espera lo decide la base; aquí se decide quién recibe el RUC.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CambioDeFicha,
  CambioDeFichaResuelto,
  CancelarCambioDeFicha,
  FichaDelNegocio,
  GuardarFicha,
  ResolverCambioDeFicha,
} from "../contratos/ficha-del-negocio.ts";
import type { GuardarLocal } from "../contratos/local.ts";
import type { EsDePersonaNatural, SituacionDelIdentificador } from "../contratos/puertos.ts";
import { ConId, crearContextos, cuerpo, fecha, json, problema } from "./comun.ts";
import {
  conOtraClave,
  datoDeLaFicha,
  FalloEnLaTransaccion,
  falloDeLaBase,
  respuesta,
} from "./problema.ts";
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
    409: problema(
      "La ficha o el local cambiaron desde que se abrieron, o el local tiene una entrevista que no pasó",
    ),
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

/** Lo que falla al guardar el local, dicho del local: su versión no es la de la ficha. */
const DEL_LOCAL = {
  "talento.errores.no_encontrado": "talento.errores.local.no_encontrado",
  "talento.errores.aviso_cambio": "talento.errores.local.cambio",
  "talento.errores.operacion_repetida": "talento.errores.local.cambio",
} as const;

/**
 * El local de «Guardar cambios», en la misma transacción que la ficha y antes que ella: es
 * el orden de los candados de la base. Lo que falla se dice del local, y se deshace todo.
 */
async function guardarLocal(tx: Transaccion, l: GuardarLocal): Promise<void> {
  const elegido = l.distrito;
  try {
    await tx.consultar("select empleo.guardar_local($1, $2, $3, $4, $5, $6, $7, $8)", [
      l.opId,
      "id" in l ? l.id : null,
      "id" in l ? l.version : null,
      l.nombre,
      l.direccion,
      elegido && "escrito" in elegido ? elegido.escrito : null,
      elegido && "codigo" in elegido ? elegido.codigo : null,
      "zonaHoraria" in l ? l.zonaHoraria : null,
    ]);
  } catch (e) {
    const fallo = falloDeLaBase(e);
    if (fallo) throw new FalloEnLaTransaccion(conOtraClave(fallo, DEL_LOCAL));
    throw e;
  }
}

/** La ficha como la da empleo.mi_ficha: siempre con el identificador, que aquí se filtra. */
interface FichaDeLaBase extends Omit<FichaDelNegocio, "ruc"> {
  identificadorTributario: string;
  paisCodigo: string;
  razonSocial: string | null;
  situacionDelRuc: SituacionDelIdentificador | null;
  /** null si el RUC todavía no se consultó. */
  esDePersona: boolean | null;
}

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
      if (p.local) await guardarLocal(tx, p.local);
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
