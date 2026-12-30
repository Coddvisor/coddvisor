// Una cuenta para cada lado (RF-TAL-60, R53): de qué lado está quien pregunta,
// el aviso de que el perfil de una dueña se borra, y qué se retira si acepta una
// invitación. Las tres abren a la persona sin negocio. La regla la hace cumplir
// la base; aquí solo se lee y se traduce.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AlAceptarInvitacion, AvisoDeBorradoLeido, MiLado } from "../contratos/lado.ts";
import { crearContextos, fecha, json, problema } from "./comun.ts";
import { respuesta } from "./problema.ts";
import type { BaseDeEmpleo, LeerSesion, PorteroDeEmpleo, Transaccion } from "./puertas.ts";

export interface DependenciasDelLado {
  readonly base: BaseDeEmpleo;
  readonly portero: PorteroDeEmpleo;
  readonly sesion: LeerSesion;
}

/**
 * De qué lado está la cuenta abierta, para la cabecera de cada página: identidad
 * llama a la función en su misma consulta y no sabe qué dice.
 */
export const ladoDeLaCuenta = {
  funcion: "empleo.de_que_lado()",
  leer(valor: unknown) {
    const l = valor as { rige?: boolean; trabaja?: boolean } | null | undefined;
    return { trabajaEnUnNegocio: l?.trabaja ?? false, unaCuentaPorLado: l?.rige ?? false };
  },
} as const;

/** Deja en la transacción la marca de lo que la persona leyó: la base la compara al sumarla al negocio. */
export async function dejarLoLeido(tx: Transaccion, enterado: string): Promise<void> {
  await tx.consultar("select pg_catalog.set_config('coddvisor.enterado', $1, true)", [enterado]);
}

/**
 * El fallo de registrar un negocio o de aceptar una invitación cuando lo frena la
 * regla de Talento, o null si no es de ella. identidad corre las dos cosas y no
 * sabe qué significa: responde lo que esto le diga.
 */
export function falloAlCambiarDeLado(e: unknown): { status: 409; clave: string } | null {
  switch ((e as { code?: unknown }).code) {
    case "CV481":
      return { status: 409, clave: "talento.errores.cuenta_que_busca_trabajo" };
    case "CV482":
      return { status: 409, clave: "talento.errores.lea_lo_que_se_retira" };
    default:
      return null;
  }
}

const rutaMiLado = createRoute({
  method: "get",
  path: "/api/talento/mi-lado",
  responses: {
    200: json(MiLado, "De qué lado está la cuenta y qué le queda del otro"),
    403: problema("Sin sesión"),
  },
});
const rutaAvisoDeBorrado = createRoute({
  method: "post",
  path: "/api/talento/perfil/aviso-de-borrado",
  responses: {
    200: json(AvisoDeBorradoLeido, "La fecha del borrado; repetirlo da la misma"),
    403: problema("Sin sesión"),
    409: problema("No hay un perfil por borrar"),
    503: problema("Se cruzó con otra operación: se puede repetir"),
  },
});
const rutaAlAceptar = createRoute({
  method: "get",
  path: "/api/talento/al-aceptar/{negocioId}",
  request: { params: z.object({ negocioId: z.uuid() }) },
  responses: {
    200: json(AlAceptarInvitacion, "Qué pasa con lo suyo si acepta"),
    400: problema("El negocio no es un identificador"),
    403: problema("Sin sesión"),
    404: problema("Ese negocio no la tiene invitada: igual si no existe"),
  },
});

export function rutasDelLado(d: DependenciasDelLado) {
  const app = new OpenAPIHono({
    defaultHook: (r) => {
      if (!r.success) return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conPersona } = crearContextos(d);

  app.openapi(rutaMiLado, async (c) => {
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{
        l: Omit<MiLado, "seBorraEl"> & { seBorraEn: string | null };
      }>("select empleo.mi_lado() as l");
      if (!f) throw new Error("empleo.mi_lado no devolvió nada");
      return f.l;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { seBorraEn, ...lado } = r.ok;
    return c.json({ ...lado, seBorraEl: fecha(seBorraEn) }, 200);
  });

  app.openapi(rutaAvisoDeBorrado, async (c) => {
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ f: Date | string }>(
        "select empleo.leer_aviso_de_borrado() as f",
      );
      const seBorraEl = fecha(f?.f ?? null);
      if (!seBorraEl) throw new Error("empleo.leer_aviso_de_borrado no devolvió la fecha");
      return seBorraEl;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json({ seBorraEl: r.ok }, 200);
  });

  app.openapi(rutaAlAceptar, async (c) => {
    const { negocioId } = c.req.valid("param");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ r: AlAceptarInvitacion }>(
        "select empleo.al_aceptar($1) as r",
        [negocioId],
      );
      if (!f) throw new Error("empleo.al_aceptar no devolvió nada");
      return f.r;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json(r.ok, 200);
  });
  return app;
}
