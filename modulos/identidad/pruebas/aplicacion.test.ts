// identidad no sabe de Talento (identidad.md; 05-modulos.md): la cookie de la
// sesión, su prefijo, la dirección a la que vuelve un error y los orígenes de
// confianza los pasa la aplicación que la monta. Así el sistema de gestión usa
// la misma identidad sin tocar su código. Revisión adversaria de R1.
import { readdirSync, readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { esquema } from "../base/esquema.ts";
import { crearAutenticacion, type EntradaDeLaAplicacion } from "../servidor/autenticacion.ts";
import { baseDeEntrada, comoAdmin, perfil, permitirAlta } from "./apoyo.ts";
import { CLIENTE, type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

/**
 * Otra aplicación, que no es Talento, con su propia entrada y su propio
 * sistema, que no pide el acceso del negocio (se anota en beforeAll).
 */
const OTRA = "https://gestion.coddvisor.test";
const OTRA_APLICACION: EntradaDeLaAplicacion = {
  origen: OTRA,
  origenesDeConfianza: [OTRA, "https://caja.coddvisor.test"],
  cookie: { nombre: "__Host-coddvisor-gestion", prefijo: "coddvisor-gestion" },
  urlDeError: `${OTRA}/ingresar`,
  nombreParaLaAppDeCodigos: "Aplicación de prueba",
  sistema: "otra_aplicacion",
};

let google: GoogleFalso;
let pg: PGlite;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  pg = await baseDeEntrada();
  await comoAdmin(pg, () =>
    pg.query(
      "insert into control.sistema_del_equipo (codigo, clave_de_texto, orden, requiere_acceso) values ('otra_aplicacion', 'x', 99, false)",
    ),
  );
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
  await pg.close();
});

const autenticacion = (aplicacion: EntradaDeLaAplicacion) =>
  crearAutenticacion({
    db: drizzle({ client: pg, schema: esquema }),
    aplicacion,
    secreto: "secreto-de-prueba-que-no-es-de-nadie-0123456789",
    google: { clienteId: CLIENTE, clienteSecreto: "secreto-del-cliente-de-prueba" },
  });

/** Pide entrar desde un origen y vuelve de Google con el código de la persona. */
async function entrarDesde(origen: string, auth = autenticacion(OTRA_APLICACION)) {
  const p = perfil();
  await permitirAlta(pg, p.email);
  const inicio = await auth.handler(
    new Request(`${OTRA}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: origen },
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    }),
  );
  if (inicio.status !== 200) return { inicio, vuelta: null };
  const state = new URL(((await inicio.json()) as { url: string }).url).searchParams.get("state");
  const cookie = inicio.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const vuelta = await auth.handler(
    new Request(
      `${OTRA}/api/auth/callback/google?code=${encodeURIComponent(google.codigoPara(p))}&state=${encodeURIComponent(state ?? "")}`,
      { headers: { cookie } },
    ),
  );
  return { inicio, vuelta };
}

describe("RF-TAL-01: la entrada la configura la aplicación que monta identidad", () => {
  test("RF-TAL-01: la cookie de la sesión lleva el nombre y el prefijo que pasa la aplicación", async () => {
    const { inicio, vuelta } = await entrarDesde(OTRA);
    expect(inicio.status).toBe(200);
    const cookies = [...inicio.headers.getSetCookie(), ...(vuelta?.headers.getSetCookie() ?? [])];
    const sesion = cookies.find(
      (c) =>
        c.startsWith("__Host-coddvisor-gestion=") && !c.startsWith("__Host-coddvisor-gestion=;"),
    );
    expect(sesion, cookies.join("\n")).toBeDefined();
    for (const c of cookies) {
      expect(c, c).not.toMatch(/talento/i);
      expect(c.split("=")[0], c).toMatch(
        /^(__Host-coddvisor-gestion$|__Host-coddvisor-gestion\.oauth_state$|coddvisor-gestion\.)/,
      );
    }
  });

  test("RF-TAL-01: un error de la entrada vuelve a la dirección que pasa la aplicación", async () => {
    const auth = autenticacion(OTRA_APLICACION);
    const r = await auth.handler(
      new Request(`${OTRA}/api/auth/callback/google?code=x&state=no-existe`),
    );
    const ubicacion = new URL(r.headers.get("location") ?? "", OTRA);
    expect(`${ubicacion.origin}${ubicacion.pathname}`).toBe(OTRA_APLICACION.urlDeError);
    expect(ubicacion.searchParams.get("error")).not.toBeNull();
  });

  test("RF-TAL-01: el regreso va a cualquiera de sus orígenes de confianza, y a otro no", async () => {
    const auth = autenticacion(OTRA_APLICACION);
    const pedir = (callbackURL: string) =>
      auth.handler(
        new Request(`${OTRA}/api/auth/sign-in/social`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: OTRA },
          body: JSON.stringify({ provider: "google", callbackURL, disableRedirect: true }),
        }),
      );
    expect((await pedir("https://caja.coddvisor.test/")).status).toBe(200);
    expect((await pedir("https://talento.coddvisor.test/")).status).toBe(403);
  });

  test("RF-TAL-01: una cookie de sesión sin el prefijo __Host- no se acepta", () => {
    expect(() =>
      autenticacion({ ...OTRA_APLICACION, cookie: { nombre: "sesion", prefijo: "x" } }),
    ).toThrow(/__Host-/);
  });

  test("RF-TAL-01: el código de identidad no escribe la cookie, el regreso ni el origen de Talento", () => {
    const carpetas = ["../servidor/", "../dominio/", "../contratos/", "../base/"];
    const encontrados: string[] = [];
    for (const carpeta of carpetas) {
      const url = new URL(carpeta, import.meta.url);
      for (const archivo of readdirSync(url).filter((a) => a.endsWith(".ts"))) {
        const codigo = readFileSync(new URL(archivo, url), "utf8")
          .split("\n")
          .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
          .join("\n");
        for (const m of codigo.matchAll(/["'`][^"'`\n]*talento[^"'`\n]*["'`]/gi))
          encontrados.push(`${carpeta}${archivo}: ${m[0]}`);
      }
    }
    expect(encontrados).toEqual([]);
  });
});
