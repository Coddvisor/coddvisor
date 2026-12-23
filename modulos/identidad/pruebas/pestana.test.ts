// La persona y el negocio de la pestaña (RNF-SEG-01; plan de «Entrar con
// Google», decisión 5). Con otro negocio activo, o con otra persona, leer y
// guardar responden 409 y no se guarda nada; sin los encabezados, 400. Los
// encabezados solo comprueban: no eligen el negocio. Así lo monta el sistema;
// Talento, con soloSiLaDice, compara solo si llegan (R24).
import type { PGlite } from "@electric-sql/pglite";
import { OpenAPIHono } from "@hono/zod-openapi";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { ENCABEZADO_DE_LA_CUENTA, ENCABEZADO_DEL_NEGOCIO } from "../contratos/pestana.ts";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import {
  DE_LA_PERSONA_EN_IDENTIDAD,
  exigirLaPestana,
  LIBRES_DE_IDENTIDAD,
} from "../servidor/pestana.ts";
import { crearPortero } from "../servidor/portero.ts";
import { lectorDeSesion } from "../servidor/rutas.ts";
import { rutasDeLaSesion } from "../servidor/rutas-de-la-sesion.ts";
import { rutasDeModulos } from "../servidor/rutas-de-modulos.ts";
import { lectorConSuNegocio } from "../servidor/unico-negocio.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  baseDeLaApp,
  comoAdmin,
  cuentaDe,
  entrar,
  LLAVE_DEL_PORTERO,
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

let google: GoogleFalso;
let pg: PGlite;
let talento: Autenticacion;
let sistema: Autenticacion;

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
});

/** Una app con las rutas de la sesión y de los módulos; con la pestaña, si se pide. */
function app(conLaPestana: boolean) {
  const sesion = lectorDeSesion(sistema);
  const a = new OpenAPIHono();
  if (conLaPestana)
    a.use(
      "*",
      exigirLaPestana({
        sesion,
        libres: LIBRES_DE_IDENTIDAD,
        deLaPersona: DE_LA_PERSONA_EN_IDENTIDAD,
      }),
    );
  const base = baseDeLaApp(pg);
  const portero = crearPortero(LLAVE_DEL_SISTEMA);
  a.route(
    "/",
    rutasDeLaSesion({ base, portero, sesion, secretoDeBorradores: "secreto-de-prueba" }),
  );
  a.route("/", rutasDeModulos({ base, portero, sesion }));
  return a;
}

/** Una persona con dos negocios con el sistema, con el primero activo en su sesión. */
async function duenaDeDos() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  await entrar(talento, google, p);
  const cuenta = await cuentaDe(pg, p.email);
  const a = await negocioDePrueba(pg, cuenta, { nombre: "A" });
  const b = await negocioDePrueba(pg, cuenta, { nombre: "B" });
  const cookie = (await entrar(sistema, google, p, SISTEMA)).cookieDeSesion ?? "";
  await comoAdmin(pg, () =>
    pg.query(
      "update control.sesion set negocio_activo_id = $1 where cuenta_id = $2 and sistema_codigo = 'sistema'",
      [a, cuenta],
    ),
  );
  return { cuenta, a, b, cookie };
}

const pedir = (
  en: OpenAPIHono,
  ruta: string,
  cookie: string,
  pestana: { cuenta?: string; negocio?: string },
  cuerpo?: unknown,
) => {
  const headers: Record<string, string> = { cookie };
  if (pestana.cuenta) headers[ENCABEZADO_DE_LA_CUENTA] = pestana.cuenta;
  if (pestana.negocio) headers[ENCABEZADO_DEL_NEGOCIO] = pestana.negocio;
  return en.request(
    `${ORIGEN_DEL_SISTEMA}${ruta}`,
    cuerpo === undefined
      ? { headers }
      : {
          method: "POST",
          headers: { ...headers, "content-type": "application/json", origin: ORIGEN_DEL_SISTEMA },
          body: JSON.stringify(cuerpo),
        },
  );
};
const clave = async (r: Response) => ((await r.json()) as { clave: string }).clave;
const apagar = (negocioId: string) => ({
  opId: crypto.randomUUID(),
  negocioId,
  version: 0,
  encendido: false,
});
const modulosGuardados = () =>
  comoAdmin(pg, async () =>
    Number(
      (
        await pg.query<{ n: number }>(
          "select count(*)::int as n from configuracion.modulo_del_negocio",
        )
      ).rows[0]?.n,
    ),
  );

describe("RNF-SEG-01: la pestaña dice en qué persona y en qué negocio está", () => {
  test("RNF-SEG-01: con otro negocio activo, leer y guardar responden 409 y no se guarda nada", async () => {
    const x = await duenaDeDos();
    const en = app(true);
    const deB = { cuenta: x.cuenta, negocio: x.b };
    const leer = await pedir(en, "/api/modulos", x.cookie, deB);
    expect(leer.status).toBe(409);
    expect(await clave(leer)).toBe("identidad.errores.otro_negocio_activo");
    expect((await pedir(en, "/api/sesion", x.cookie, deB)).status).toBe(409);
    const antes = await modulosGuardados();
    const guardar = await pedir(en, "/api/modulos/tesoreria", x.cookie, deB, apagar(x.b));
    expect(guardar.status).toBe(409);
    expect(await modulosGuardados()).toBe(antes);
  });

  test("RNF-SEG-01: con otra persona, también", async () => {
    const x = await duenaDeDos();
    const otra = await duenaDeDos();
    const en = app(true);
    const deOtra = { cuenta: otra.cuenta, negocio: x.a };
    const leer = await pedir(en, "/api/sesion", x.cookie, deOtra);
    expect(leer.status).toBe(409);
    expect(await clave(leer)).toBe("identidad.errores.otra_persona");
    const antes = await modulosGuardados();
    expect((await pedir(en, "/api/modulos/tesoreria", x.cookie, deOtra, apagar(x.a))).status).toBe(
      409,
    );
    expect(await modulosGuardados()).toBe(antes);
    expect(
      (await pedir(en, "/api/sesion/uso", x.cookie, { cuenta: otra.cuenta }, { haceSegundos: 0 }))
        .status,
    ).toBe(409);
  });

  test("RNF-SEG-01: sin los encabezados, 400; lo que no es de un negocio no los pide", async () => {
    const x = await duenaDeDos();
    const en = app(true);
    const sinNada = await pedir(en, "/api/modulos", x.cookie, {});
    expect(sinNada.status).toBe(400);
    expect(await clave(sinNada)).toBe("identidad.errores.pestana_sin_datos");
    expect((await pedir(en, "/api/sesion", x.cookie, { cuenta: x.cuenta })).status).toBe(400);
    expect((await pedir(en, "/api/sesion/uso", x.cookie, {}, { haceSegundos: 0 })).status).toBe(
      400,
    );
    expect(
      (await pedir(en, "/api/sesion/uso", x.cookie, { cuenta: x.cuenta }, { haceSegundos: 0 }))
        .status,
    ).toBe(200);
    expect((await pedir(en, "/api/negocios", x.cookie, {})).status).toBe(200);
  });

  test("RNF-SEG-01: los encabezados no eligen el negocio: sale el de la sesión", async () => {
    const x = await duenaDeDos();
    const en = app(true);
    const r = await pedir(en, "/api/sesion", x.cookie, { cuenta: x.cuenta, negocio: x.a });
    expect(r.status).toBe(200);
    expect(((await r.json()) as { negocioId: string }).negocioId).toBe(x.a);
  });

  test("RNF-SEG-01: sin la pestaña montada no se piden", async () => {
    const x = await duenaDeDos();
    expect((await pedir(app(false), "/api/modulos", x.cookie, {})).status).toBe(200);
  });
});

describe("RNF-SEG-01: con soloSiLaDice (Talento), compara cuando la pestaña dice quién es", () => {
  /** Las rutas detrás de la pestaña de Talento, con el lector que usa el único negocio de la persona. */
  function appDeTalento() {
    const base = baseDeLaApp(pg);
    const portero = crearPortero(LLAVE_DEL_PORTERO);
    const leida = lectorDeSesion(talento);
    const sesion = vi.fn(lectorConSuNegocio({ base, portero, leer: leida }));
    const a = new OpenAPIHono();
    a.use(
      "*",
      exigirLaPestana({ sesion, libres: LIBRES_DE_IDENTIDAD, deLaPersona: [], soloSiLaDice: true }),
    );
    a.all("*", (c) => c.json({ llego: true }));
    return { a, sesion };
  }
  /** Una dueña en Talento, con los negocios que se pidan y su sesión sin ninguno anotado. */
  async function duenaEnTalento(cuantos: number) {
    const p = perfil();
    await permitirAlta(pg, p.email);
    const cookie = (await entrar(talento, google, p)).cookieDeSesion ?? "";
    const cuenta = await cuentaDe(pg, p.email);
    const negocios: string[] = [];
    for (let i = 0; i < cuantos; i++) negocios.push(await negocioDePrueba(pg, cuenta));
    return { cookie, cuenta, negocios };
  }
  const activo = (cuenta: string, negocio: string) =>
    comoAdmin(pg, () =>
      pg.query("update control.sesion set negocio_activo_id = $1 where cuenta_id = $2", [
        negocio,
        cuenta,
      ]),
    );

  test("RNF-SEG-01: sin encabezados pasa y no lee la sesión", async () => {
    const x = await duenaEnTalento(1);
    const { a, sesion } = appDeTalento();
    expect((await pedir(a, "/api/negocio", x.cookie, {})).status).toBe(200);
    expect((await pedir(a, "/api/negocio/invitaciones", x.cookie, {}, {})).status).toBe(200);
    expect(sesion).not.toHaveBeenCalled();
  });

  test("RNF-SEG-01: con otro negocio, 409; con otra persona, 409 con su texto; con los suyos, pasa", async () => {
    const x = await duenaEnTalento(2);
    const [uno = "", otro = ""] = x.negocios;
    await activo(x.cuenta, uno);
    const { a } = appDeTalento();
    const conOtro = await pedir(a, "/api/negocio", x.cookie, { cuenta: x.cuenta, negocio: otro });
    expect(conOtro.status).toBe(409);
    expect(await clave(conOtro)).toBe("identidad.errores.otro_negocio_activo");
    const otraPersona = await pedir(a, "/api/negocio", x.cookie, {
      cuenta: crypto.randomUUID(),
      negocio: uno,
    });
    expect(otraPersona.status).toBe(409);
    expect(await clave(otraPersona)).toBe("identidad.errores.otra_persona");
    expect(
      (await pedir(a, "/api/negocio", x.cookie, { cuenta: x.cuenta, negocio: uno })).status,
    ).toBe(200);
  });

  test("RNF-SEG-01: si llega uno solo de los dos, compara ese", async () => {
    const x = await duenaEnTalento(2);
    const [uno = "", otro = ""] = x.negocios;
    await activo(x.cuenta, uno);
    const { a } = appDeTalento();
    const estado = async (pestana: { cuenta?: string; negocio?: string }) =>
      (await pedir(a, "/api/negocio", x.cookie, pestana)).status;
    expect(await estado({ negocio: otro })).toBe(409);
    expect(await estado({ negocio: uno })).toBe(200);
    expect(await estado({ cuenta: crypto.randomUUID() })).toBe(409);
    expect(await estado({ cuenta: x.cuenta })).toBe(200);
  });

  test("RF-TAL-02: con un solo negocio y la sesión vacía, el encabezado de ese negocio pasa; con dos, no se adivina", async () => {
    const { a } = appDeTalento();
    const x = await duenaEnTalento(1);
    const deX = { cuenta: x.cuenta, negocio: x.negocios[0] ?? "" };
    expect((await pedir(a, "/api/negocio", x.cookie, deX)).status).toBe(200);
    const y = await duenaEnTalento(2);
    const deY = { cuenta: y.cuenta, negocio: y.negocios[0] ?? "" };
    expect((await pedir(a, "/api/negocio", y.cookie, deY)).status).toBe(409);
  });

  test("RNF-SEG-01: sin sesión no hay qué comparar: responde la ruta", async () => {
    const { a } = appDeTalento();
    const deNadie = { cuenta: crypto.randomUUID(), negocio: crypto.randomUUID() };
    expect((await pedir(a, "/api/negocio", "", deNadie)).status).toBe(200);
  });
});
