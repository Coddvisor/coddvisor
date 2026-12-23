// Lo que comparten las pruebas de identidad: una base con todas las migraciones,
// Better Auth sobre ella con su propio rol, y la entrada completa con el Google
// falso.
import { createHash } from "node:crypto";
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { esquema } from "../base/esquema.ts";
import {
  type Autenticacion,
  crearAutenticacion,
  type EntradaDeLaAplicacion,
} from "../servidor/autenticacion.ts";
import type { BaseDeLaApp, Transaccion } from "../servidor/portero.ts";
import { CLIENTE, type GoogleFalso, type Perfil } from "./google-falso.ts";

export const ORIGEN = "https://talento.coddvisor.test";
export const NOMBRE_DE_LA_COOKIE = "__Host-coddvisor-talento";

/** Talento monta identidad con su origen, su cookie y su pantalla de entrar. */
export const TALENTO: EntradaDeLaAplicacion = {
  origen: ORIGEN,
  origenesDeConfianza: [ORIGEN],
  cookie: { nombre: NOMBRE_DE_LA_COOKIE, prefijo: "coddvisor-talento" },
  urlDeError: `${ORIGEN}/entrar`,
  nombreParaLaAppDeCodigos: "Aplicación de prueba",
  sistema: "talento",
};
export const LLAVE_DEL_PORTERO = `llave-de-prueba-${crypto.randomUUID()}`;

export const ORIGEN_DEL_SISTEMA = "https://app.coddvisor.test";
export const COOKIE_DEL_SISTEMA = "__Host-coddvisor-gestion";

/** El sistema monta la misma identidad con su origen, su cookie y su sistema. */
export const SISTEMA: EntradaDeLaAplicacion = {
  origen: ORIGEN_DEL_SISTEMA,
  origenesDeConfianza: [ORIGEN_DEL_SISTEMA],
  cookie: { nombre: COOKIE_DEL_SISTEMA, prefijo: "coddvisor-gestion" },
  urlDeError: `${ORIGEN_DEL_SISTEMA}/entrar`,
  nombreParaLaAppDeCodigos: "Sistema de prueba",
  sistema: "sistema",
  pideAcceso: true,
  renuevaLaSesion: false,
  diasDeLaCookie: 31,
  eligeLaCuenta: true,
  cancelarSinError: true,
};

/** Una base migrada, con la llave del portero puesta y Better Auth con su rol. */
export async function baseDeEntrada(): Promise<PGlite> {
  const pg = await baseMigrada();
  await pg.query("select portero.poner_llave($1)", [
    createHash("sha256").update(LLAVE_DEL_PORTERO).digest("hex"),
  ]);
  await pg.exec("set role coddvisor_autenticacion");
  return pg;
}

export function autenticacionDePrueba(
  pg: PGlite,
  envolverAdaptador = true,
  aplicacion: EntradaDeLaAplicacion = TALENTO,
  secreto = "secreto-de-prueba-que-no-es-de-nadie-0123456789",
): Autenticacion {
  return crearAutenticacion({
    db: drizzle({ client: pg, schema: esquema }),
    aplicacion,
    secreto,
    google: { clienteId: CLIENTE, clienteSecreto: "secreto-del-cliente-de-prueba" },
    envolverAdaptador,
  });
}

export interface Entrada {
  urlDeGoogle: URL;
  respuesta: Response;
  ubicacion: string | null;
  cookies: string[];
  /** La cookie de sesión lista para mandar, o null. */
  cookieDeSesion: string | null;
}

/** Empieza a entrar: la respuesta trae la cookie de la entrada, con el state cifrado (R32). */
export async function pedirEntrada(
  auth: Autenticacion,
  callbackURL = "/",
  entrada: EntradaDeLaAplicacion = TALENTO,
  errorCallbackURL?: string,
) {
  const origen = entrada.origen;
  const inicio = await auth.handler(
    new Request(`${origen}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: origen },
      body: JSON.stringify({
        provider: "google",
        callbackURL,
        errorCallbackURL,
        disableRedirect: true,
      }),
    }),
  );
  return inicio;
}

/** Hace la entrada completa con el Google falso: pedir y volver con el código. */
export async function entrar(
  auth: Autenticacion,
  google: GoogleFalso,
  perfil: Perfil,
  entrada: EntradaDeLaAplicacion = TALENTO,
  regreso: { readonly bien?: string; readonly siFalla?: string } = {},
): Promise<Entrada> {
  const inicio = await pedirEntrada(auth, regreso.bien ?? "/", entrada, regreso.siFalla);
  if (inicio.status !== 200)
    throw new Error(`sign-in/social: ${inicio.status} ${await inicio.text()}`);
  const { url } = (await inicio.json()) as { url: string };
  const urlDeGoogle = new URL(url);
  const cookiesDeInicio = inicio.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const codigo = google.codigoPara(perfil);
  const respuesta = await auth.handler(
    new Request(
      `${entrada.origen}/api/auth/callback/google?code=${encodeURIComponent(codigo)}&state=${encodeURIComponent(urlDeGoogle.searchParams.get("state") ?? "")}`,
      { headers: { cookie: cookiesDeInicio } },
    ),
  );
  const cookies = respuesta.headers.getSetCookie();
  const nombre = entrada.cookie.nombre;
  const sesion = cookies.find((c) => c.startsWith(`${nombre}=`) && !c.startsWith(`${nombre}=;`));
  return {
    urlDeGoogle,
    respuesta,
    ubicacion: respuesta.headers.get("location"),
    cookies,
    cookieDeSesion: sesion ? (sesion.split(";")[0] ?? null) : null,
  };
}

/** Corre fn como el dueño de la base (PGlite es superusuario) y vuelve al rol de Better Auth. */
export async function comoAdmin<T>(pg: PGlite, fn: () => Promise<T>): Promise<T> {
  await pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await pg.exec("set role coddvisor_autenticacion");
  }
}

export async function permitirAlta(
  pg: PGlite,
  correo: string,
  desde = new Date(Date.now() - 60_000),
  hasta: Date | null = null,
) {
  await comoAdmin(pg, () =>
    pg.query(
      "insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta) values (nucleo.uuid_nuevo(), $1, $2, $3)",
      [correo, desde, hasta],
    ),
  );
}

export const perfil = (p: Partial<Perfil> = {}): Perfil => ({
  sub: `sub-${crypto.randomUUID()}`,
  email: `persona-${crypto.randomUUID().slice(0, 8)}@example.com`,
  email_verified: true,
  name: "Persona de Prueba",
  ...p,
});

export async function sesionActual(
  auth: Autenticacion,
  cookie: string,
  entrada: EntradaDeLaAplicacion = TALENTO,
) {
  const r = await auth.handler(
    new Request(`${entrada.origen}/api/auth/get-session`, { headers: { cookie } }),
  );
  return (await r.json()) as {
    user: { id: string; email: string };
    session: { token: string };
  } | null;
}

/**
 * Un negocio de ensayo con la cuenta como dueña principal y, si se pide, con el
 * sistema desde hace un minuto. Lo escribe la prueba como dueña de la base:
 * todavía nadie de la aplicación da el sistema. Devuelve el negocio.
 */
export async function negocioDePrueba(
  pg: PGlite,
  cuenta: string,
  { conElSistema = true, rol = "dueno", nombre = "Tienda de prueba" } = {},
): Promise<string> {
  const negocio = crypto.randomUUID();
  const membresia = crypto.randomUUID();
  await comoAdmin(pg, async () => {
    await pg.exec("begin");
    try {
      await pg.query("insert into nucleo.tenant (id, nombre) values ($1, $2)", [negocio, nombre]);
      const duena = rol === "dueno" ? cuenta : await cuentaSuelta(pg);
      await pg.query(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, true, 'activa')",
        [negocio, membresia, duena],
      );
      await pg.query(
        "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
        [negocio, membresia],
      );
      if (duena !== cuenta) {
        const otra = crypto.randomUUID();
        await pg.query(
          "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
          [negocio, otra, cuenta],
        );
        await pg.query(
          "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
          [negocio, otra, rol],
        );
      }
      if (conElSistema)
        await pg.query(
          "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
          [negocio],
        );
      await pg.exec("commit");
    } catch (e) {
      await pg.exec("rollback");
      throw e;
    }
  });
  return negocio;
}

/** Una cuenta que nunca entró, con su alta permitida, como la deja Better Auth. Corre como dueña de la base. */
async function cuentaSuelta(pg: PGlite): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await pg.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await pg.query(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** El id de la cuenta de un correo. */
export async function cuentaDe(pg: PGlite, correo: string): Promise<string> {
  const r = await comoAdmin(pg, () =>
    pg.query<{ id: string }>("select id from control.cuenta where correo = $1", [correo]),
  );
  return r.rows[0]?.id as string;
}

/** La llave del portero del servidor del sistema: distinta de la de Talento. */
export const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;

/** Anota la llave del servidor del sistema, como quien despliega. */
export async function ponerLlaveDelSistema(pg: PGlite): Promise<void> {
  await comoAdmin(pg, () =>
    pg.query("select portero.poner_llave_de($1, 'sistema')", [
      createHash("sha256").update(LLAVE_DEL_SISTEMA).digest("hex"),
    ]),
  );
}

/** La base de la aplicación sobre PGlite: cada transacción con el rol de la aplicación. */
export function baseDeLaApp(pg: PGlite): BaseDeLaApp {
  return {
    enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      return pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_app");
        return fn({
          async consultar<F>(sql: string, params: readonly unknown[] = []) {
            return (await tx.query<F>(sql, [...params])).rows;
          },
        });
      });
    },
  };
}
