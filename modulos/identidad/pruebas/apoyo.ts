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
};
export const LLAVE_DEL_PORTERO = `llave-de-prueba-${crypto.randomUUID()}`;

/** Una base migrada, con la llave del portero puesta y Better Auth con su rol. */
export async function baseDeEntrada(): Promise<PGlite> {
  const pg = await baseMigrada();
  await pg.query("select portero.poner_llave($1)", [
    createHash("sha256").update(LLAVE_DEL_PORTERO).digest("hex"),
  ]);
  await pg.exec("set role coddvisor_autenticacion");
  return pg;
}

export function autenticacionDePrueba(pg: PGlite, envolverAdaptador = true): Autenticacion {
  return crearAutenticacion({
    db: drizzle({ client: pg, schema: esquema }),
    aplicacion: TALENTO,
    secreto: "secreto-de-prueba-que-no-es-de-nadie-0123456789",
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

/** La cookie de inicio (el state firmado) que deja pedir la entrada. */
export async function pedirEntrada(auth: Autenticacion, callbackURL = "/") {
  const inicio = await auth.handler(
    new Request(`${ORIGEN}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGEN },
      body: JSON.stringify({ provider: "google", callbackURL, disableRedirect: true }),
    }),
  );
  return inicio;
}

/** Hace la entrada completa con el Google falso: pedir y volver con el código. */
export async function entrar(
  auth: Autenticacion,
  google: GoogleFalso,
  perfil: Perfil,
): Promise<Entrada> {
  const inicio = await pedirEntrada(auth);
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
      `${ORIGEN}/api/auth/callback/google?code=${encodeURIComponent(codigo)}&state=${encodeURIComponent(urlDeGoogle.searchParams.get("state") ?? "")}`,
      { headers: { cookie: cookiesDeInicio } },
    ),
  );
  const cookies = respuesta.headers.getSetCookie();
  const sesion = cookies.find(
    (c) => c.startsWith(`${NOMBRE_DE_LA_COOKIE}=`) && !c.startsWith(`${NOMBRE_DE_LA_COOKIE}=;`),
  );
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

export async function sesionActual(auth: Autenticacion, cookie: string) {
  const r = await auth.handler(
    new Request(`${ORIGEN}/api/auth/get-session`, { headers: { cookie } }),
  );
  return (await r.json()) as {
    user: { id: string; email: string };
    session: { token: string };
  } | null;
}
