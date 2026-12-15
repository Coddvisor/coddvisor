// Las rutas de la sesión del sistema (RNF-SEG-01, RF-NEG-13; plan de «Entrar
// con Google», decisiones 3 y 6): GET /api/negocios, GET /api/sesion con las
// llaves de los borradores, y POST /api/sesion/uso. Ningún otro pedido alarga la
// sesión. Con el Google falso y la base de verdad.

import type { PGlite } from "@electric-sql/pglite";
import type { OpenAPIHono } from "@hono/zod-openapi";
import { OpenAPIHono as Hono } from "@hono/zod-openapi";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import { crearPortero } from "../servidor/portero.ts";
import { lectorDeSesion } from "../servidor/rutas.ts";
import { llaveDeBorradores, rutasDeLaSesion } from "../servidor/rutas-de-la-sesion.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  baseDeLaApp,
  comoAdmin,
  cuentaDe,
  entrar,
  LLAVE_DEL_SISTEMA,
  negocioDePrueba,
  ORIGEN_DEL_SISTEMA,
  perfil,
  permitirAlta,
  ponerLlaveDelSistema,
  SISTEMA,
  TALENTO,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

/** El reloj de las pruebas: un martes al mediodía en UTC. */
const AHORA = Date.parse("2026-12-15T12:00:00Z");
const SECRETO = `secreto-de-borradores-${crypto.randomUUID()}`;

let google: GoogleFalso;
let pg: PGlite;
let talento: Autenticacion;
let sistema: Autenticacion;
let app: OpenAPIHono;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  pg = await baseDeEntrada();
  await ponerLlaveDelSistema(pg);
  talento = autenticacionDePrueba(pg, true, TALENTO);
  sistema = autenticacionDePrueba(pg, true, SISTEMA);
  app = new Hono();
  app.route(
    "/",
    rutasDeLaSesion({
      base: baseDeLaApp(pg),
      portero: crearPortero(LLAVE_DEL_SISTEMA),
      sesion: lectorDeSesion(sistema),
      secretoDeBorradores: SECRETO,
      ahora: () => AHORA,
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});

const filas = <T = Record<string, unknown>>(sql: string, p: unknown[] = []) =>
  comoAdmin(pg, async () => (await pg.query<T>(sql, p)).rows);

/** Una persona que ya entró a Talento: su perfil y su cuenta. */
async function persona() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  expect((await entrar(talento, google, p)).cookieDeSesion).not.toBeNull();
  return { p, cuenta: await cuentaDe(pg, p.email) };
}

/** Entra al sistema y deja ese negocio activo en su sesión. Devuelve su cookie. */
async function entrarAlSistema(p: ReturnType<typeof perfil>, negocio: string | null) {
  const cookie = (await entrar(sistema, google, p, SISTEMA)).cookieDeSesion ?? "";
  expect(cookie).not.toBe("");
  if (negocio)
    await filas(
      "update control.sesion set negocio_activo_id = $1 where cuenta_id = (select id from control.cuenta where correo = $2) and sistema_codigo = 'sistema'",
      [negocio, p.email.toLowerCase()],
    );
  return cookie;
}

const pedir = (ruta: string, cookie: string, cuerpo?: unknown) =>
  app.request(
    `${ORIGEN_DEL_SISTEMA}${ruta}`,
    cuerpo === undefined
      ? { headers: { cookie } }
      : {
          method: "POST",
          headers: { cookie, "content-type": "application/json", origin: ORIGEN_DEL_SISTEMA },
          body: JSON.stringify(cuerpo),
        },
  );

const comoEsta = (cuenta: string) =>
  filas<{ vence: string; uso: string }>(
    "select vence_en::text as vence, ultimo_uso_en::text as uso from control.sesion where cuenta_id = $1 and sistema_codigo = 'sistema'",
    [cuenta],
  );

describe("RNF-SEG-01: GET /api/negocios", () => {
  test("RNF-SEG-01: la lista trae solo los suyos con el sistema, el último usado primero", async () => {
    const x = await persona();
    const a = await negocioDePrueba(pg, x.cuenta, { nombre: "A Bodega" });
    const b = await negocioDePrueba(pg, x.cuenta, { nombre: "B Botica", rol: "vendedor" });
    await negocioDePrueba(pg, x.cuenta, { nombre: "C Solo en Talento", conElSistema: false });
    const ajeno = await persona();
    await negocioDePrueba(pg, ajeno.cuenta, { nombre: "D Ajeno" });
    const cookie = await entrarAlSistema(x.p, b);
    const r = await pedir("/api/negocios", cookie);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      negocios: [
        { id: b, nombre: "B Botica", roles: ["vendedor"] },
        { id: a, nombre: "A Bodega", roles: ["dueno"] },
      ],
    });
  });

  test("RNF-SEG-01: sin sesión, 401", async () => {
    expect((await pedir("/api/negocios", "")).status).toBe(401);
  });
});

describe("RF-NEG-13: GET /api/sesion y POST /api/sesion/uso", () => {
  test("RF-NEG-13: ningún otro pedido alarga la sesión; el aviso de uso, sí", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const cookie = await entrarAlSistema(x.p, negocio);
    await filas(
      "update control.sesion set ultimo_uso_en = now() - interval '2 hours', vence_en = now() + interval '10 hours' where cuenta_id = $1 and sistema_codigo = 'sistema'",
      [x.cuenta],
    );
    const antes = await comoEsta(x.cuenta);
    expect((await pedir("/api/negocios", cookie)).status).toBe(200);
    const s = await pedir("/api/sesion", cookie);
    expect(s.status).toBe(200);
    const sesion = (await s.json()) as { minutosSinUso: number; venceEn: string };
    expect(sesion.minutosSinUso).toBe(12 * 60);
    expect(await comoEsta(x.cuenta)).toEqual(antes);
    const u = await pedir("/api/sesion/uso", cookie, { haceSegundos: 0 });
    expect(u.status).toBe(200);
    const plazo = (await u.json()) as { minutosSinUso: number; venceEn: string };
    expect(plazo.minutosSinUso).toBe(12 * 60);
    expect(Date.parse(plazo.venceEn)).toBeGreaterThan(Date.parse(sesion.venceEn));
    expect((await comoEsta(x.cuenta))[0]?.uso).not.toBe(antes[0]?.uso);
  });

  test("RF-NEG-13: un uso con datos que no valen es 400", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const cookie = await entrarAlSistema(x.p, negocio);
    expect((await pedir("/api/sesion/uso", cookie, { haceSegundos: -1 })).status).toBe(400);
    expect((await pedir("/api/sesion/uso", cookie, {})).status).toBe(400);
  });
});

describe("RF-NEG-13: las llaves de los borradores", () => {
  const llavesDe = async (cookie: string) =>
    (
      (await (await pedir("/api/sesion", cookie)).json()) as {
        borradores: { hoy: string; llaves: Record<string, string> };
      }
    ).borradores;

  test("RF-NEG-13: dos personas en el mismo negocio tienen llaves distintas", async () => {
    const duena = await persona();
    const negocio = await negocioDePrueba(pg, duena.cuenta);
    const vendedora = await persona();
    await comoAdmin(pg, async () => {
      const m = crypto.randomUUID();
      await pg.query(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, situacion) values ($1, $2, $3, 'activa')",
        [negocio, m, vendedora.cuenta],
      );
      await pg.query(
        "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'vendedor')",
        [negocio, m],
      );
    });
    const deLaDuena = await llavesDe(await entrarAlSistema(duena.p, negocio));
    const deLaVendedora = await llavesDe(await entrarAlSistema(vendedora.p, negocio));
    expect(deLaDuena.hoy).toBe("2026-12-15");
    expect(deLaDuena.llaves[deLaDuena.hoy]).toBe(
      llaveDeBorradores(SECRETO, duena.cuenta, negocio, "2026-12-15"),
    );
    expect(deLaDuena.llaves["2026-12-15"]).not.toBe(deLaVendedora.llaves["2026-12-15"]);
  });

  test("RF-NEG-13: la de mañana no sale hoy; salen las de hoy y los 29 días de antes", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const { llaves } = await llavesDe(await entrarAlSistema(x.p, negocio));
    const dias = Object.keys(llaves).sort();
    expect(dias).toHaveLength(30);
    expect(dias[0]).toBe("2026-11-16");
    expect(dias.at(-1)).toBe("2026-12-15");
    const manana = llaveDeBorradores(SECRETO, x.cuenta, negocio, "2026-12-16");
    expect(Object.values(llaves)).not.toContain(manana);
  });

  test("RF-NEG-13: quien ya no trabaja ahí no recibe ninguna", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta, { rol: "vendedor" });
    const cookie = await entrarAlSistema(x.p, negocio);
    await filas(
      "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
      [negocio, x.cuenta],
    );
    const r = await pedir("/api/sesion", cookie);
    expect(r.status).toBe(404);
    expect(await r.text()).not.toContain("llaves");
  });

  test("RF-NEG-13: la llave no sale en ningún registro", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const cookie = await entrarAlSistema(x.p, negocio);
    const escrito: string[] = [];
    for (const nivel of ["log", "info", "warn", "error", "debug"] as const)
      vi.spyOn(console, nivel).mockImplementation((...a: unknown[]) => {
        escrito.push(a.map(String).join(" "));
      });
    const salida = vi.spyOn(process.stdout, "write").mockImplementation((t) => {
      escrito.push(String(t));
      return true;
    });
    const { llaves } = await llavesDe(cookie);
    salida.mockRestore();
    const llave = llaves["2026-12-15"] ?? "";
    expect(llave).not.toBe("");
    expect(escrito.filter((linea) => linea.includes(llave))).toEqual([]);
  });
});
