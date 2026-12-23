// RF-TAL-16: lo que el servidor escribe en su registro cuando la base falla
// no lleva datos de la persona. En el motor de Supabase ese registro lo guarda
// Supabase, y olvidar a una persona no llega hasta ahí. Lo encontró la
// revisión adversaria de R9: Better Auth y better-call escribían en la consola
// el error de drizzle entero, y su mensaje trae los parámetros de la consulta
// (el correo, el nombre, el identificador de Google, el code_verifier de PKCE).
import { createServer, type Server } from "node:net";
import { inspect } from "node:util";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { esquema } from "@coddvisor/identidad/base";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { PREFIJO_DEL_REGISTRO } from "@coddvisor/identidad/servidor";
import type { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import { crearApp } from "../src/app.ts";
import { conexionPGlite } from "../src/conexion-pglite.ts";
import { atenderEnElMotor } from "../src/edge/servir.ts";
import { ENCABEZADOS_DEL_REPARTIDOR } from "../src/puerta.ts";
import {
  COOKIE_DE_LA_ENTRADA,
  entornoDePrueba,
  Navegador,
  ORIGEN,
  perfil,
  permitirAlta,
  resumen,
} from "./apoyo.ts";

const SECRETO = "secreto-del-repartidor-de-prueba-0123456789abcdef";
let google: GoogleFalso;
let registro: string[] = [];

/** Lo que llega a la consola, como lo escribiría el motor en su registro. */
const elRegistro = () => registro.join("\n");
/** Las líneas por las que se cuentan las fallas del servidor (identidad, registro.ts). */
const lasQueSeCuentan = () => registro.filter((l) => l.startsWith(PREFIJO_DEL_REGISTRO));

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(() => {
  registro = [];
  for (const m of ["error", "warn", "log", "info", "debug"] as const)
    vi.spyOn(console, m).mockImplementation((...a: unknown[]) => {
      registro.push(a.map((x) => (typeof x === "string" ? x : inspect(x, { depth: 8 }))).join(" "));
    });
});
afterEach(() => {
  vi.mocked(console.error).mockRestore();
  vi.mocked(console.warn).mockRestore();
  vi.mocked(console.log).mockRestore();
  vi.mocked(console.info).mockRestore();
  vi.mocked(console.debug).mockRestore();
});

describe("con la base caída, en el arranque del motor", () => {
  // La base no responde: corta cada conexión, como un proyecto que se
  // reinicia, un repartidor de conexiones lleno o una caída de red.
  let base: Server;
  let atender: (pedido: Request) => Promise<Response>;

  beforeAll(async () => {
    base = createServer((s) => s.destroy());
    await new Promise<void>((r) => base.listen(0, "127.0.0.1", r));
    const puerto = (base.address() as { port: number }).port;
    const env: Record<string, string> = {};
    for (const [k, v] of Object.entries(entornoDePrueba())) env[k] = String(v);
    env.BASE_DE_DATOS_URL = `postgres://servidor:clave@127.0.0.1:${puerto}/postgres`;
    env.BASE_DE_DATOS_URL_AUTENTICACION = `postgres://autenticacion:clave@127.0.0.1:${puerto}/postgres`;
    env.REPARTIDOR_SECRETO = SECRETO;
    atender = await atenderEnElMotor(env);
  });
  afterAll(async () => {
    await new Promise((r) => base.close(r));
  });

  /** Un navegador que llega por el repartidor, como en producción. */
  const navegador = () =>
    new Navegador({
      request(url, init) {
        const u = new URL(url);
        const headers = new Headers(init.headers);
        headers.set(ENCABEZADOS_DEL_REPARTIDOR.secreto, SECRETO);
        return atender(
          new Request(`http://motor.interno/talento${u.pathname}${u.search}`, { ...init, headers }),
        );
      },
    });

  /** Empieza a entrar: con la base caída responde bien, porque no la usa (R32). */
  async function empezar(n: Navegador) {
    const r = await n.pedir("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "google", callbackURL: "/", disableRedirect: true }),
    });
    expect(r.status).toBe(200);
    const state = new URL(((await r.json()) as { url: string }).url).searchParams.get("state");
    const cookie = n.cookies.get(COOKIE_DE_LA_ENTRADA);
    // Sin ellos, buscarlos en el registro no probaría nada.
    if (!state || !cookie) throw new Error("empezar a entrar no dejó el state o su cookie");
    return { state, cookie };
  }

  it("RF-TAL-16: empezar a entrar responde bien y no deja en el registro el code_verifier de PKCE, el state ni la cookie", async () => {
    const { state, cookie } = await empezar(navegador());
    for (const secreto of ["codeVerifier", "oauthState", state, cookie])
      expect(elRegistro()).not.toContain(secreto);
  });

  it("RF-TAL-16: volver de Google con la base caída deja el fallo en el registro, sin el code_verifier, el state ni la cookie", async () => {
    const n = navegador();
    const { state, cookie } = await empezar(n);
    const codigo = google.codigoPara(perfil());
    const r = await n.pedir(`/api/auth/callback/google?code=${codigo}&state=${state}`);
    // La persona vuelve a entrar con el error dicho como nuestro (R32, «La base caída»).
    expect(r.status).toBe(302);
    const ubicacion = new URL(r.headers.get("location") ?? "", ORIGEN);
    expect(`${ubicacion.origin}${ubicacion.pathname}`).toBe(`${ORIGEN}/entrar`);
    expect(ubicacion.searchParams.get("error")).toBe("internal_server_error");
    const verificador = google.pedidosDeToken.at(-1)?.get("code_verifier");
    if (!verificador) throw new Error("la vuelta no llegó a Google con su code_verifier");
    expect(elRegistro()).toMatch(/\[autenticación\] error/);
    for (const secreto of ["codeVerifier", "oauthState", state, cookie, verificador, codigo])
      expect(elRegistro()).not.toContain(secreto);
  });

  it("RNF-DIS-03: volver de Google con la base caída deja una sola línea «[servidor]», la que cuenta las fallas, sin datos de la persona", async () => {
    // Desde R32 la entrada falla al volver, con un 302: no pasa por alFallar,
    // que es quien anota los demás fallos con ese comienzo.
    const n = navegador();
    const { state, cookie } = await empezar(n);
    const p = perfil();
    const codigo = google.codigoPara(p);
    const r = await n.pedir(`/api/auth/callback/google?code=${codigo}&state=${state}`);
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).searchParams.get("error")).toBe(
      "internal_server_error",
    );
    expect(lasQueSeCuentan(), elRegistro()).toHaveLength(1);
    const verificador = google.pedidosDeToken.at(-1)?.get("code_verifier");
    if (!verificador) throw new Error("la vuelta no llegó a Google con su code_verifier");
    for (const dato of [state, cookie, codigo, verificador, p.sub, p.email, p.name])
      expect(elRegistro()).not.toContain(dato);
  });

  it.each([
    ["la persona cancela", "error=access_denied", "access_denied"],
    // El código de nuestro fallo, escrito en la dirección: aquí no falló nada.
    ["la dirección ya trae nuestro error", "error=internal_server_error", "internal_server_error"],
  ])(
    "RNF-DIS-03: si %s, la vuelta no deja la línea que cuenta las fallas",
    async (_, trae, error) => {
      const n = navegador();
      const { state } = await empezar(n);
      const r = await n.pedir(`/api/auth/callback/google?${trae}&state=${state}`);
      expect(new URL(r.headers.get("location") ?? "", ORIGEN).searchParams.get("error")).toBe(
        error,
      );
      expect(lasQueSeCuentan()).toEqual([]);
    },
  );

  it("RNF-DIS-03: una entrada vencida no deja la línea que cuenta las fallas", async () => {
    const n = navegador();
    const { state } = await empezar(n);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 11 * 60_000 });
    onTestFinished(() => void vi.useRealTimers());
    const r = await n.pedir(
      `/api/auth/callback/google?code=${google.codigoPara(perfil())}&state=${state}`,
    );
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).searchParams.get("error")).toBe(
      "state_mismatch",
    );
    expect(lasQueSeCuentan()).toEqual([]);
  });

  it("RF-TAL-16: una cookie de la entrada que no se puede abrir no deja en el registro la cookie ni el state", async () => {
    const n = navegador();
    const { state, cookie } = await empezar(n);
    const alterada = `${cookie.slice(0, -4)}0000`;
    n.cookies.set(COOKIE_DE_LA_ENTRADA, alterada);
    const r = await n.pedir(`/api/auth/callback/google?code=x&state=${state}`);
    expect(new URL(r.headers.get("location") ?? "", ORIGEN).searchParams.get("error")).toBe(
      "state_invalid",
    );
    expect(elRegistro()).toMatch(/state_invalid/);
    for (const secreto of [state, alterada]) expect(elRegistro()).not.toContain(secreto);
  });
});

/**
 * El cliente de PGlite de Better Auth, que corta la conexión (57P01, como al
 * reiniciarse la base) en las consultas que calzan. Anota los parámetros de
 * cada consulta que cortó, para saber qué llevaba el error.
 */
function queCortaEn<C extends object>(cliente: C, patron: RegExp, cortadas: unknown[][] = []): C {
  return new Proxy(cliente, {
    get(t, k) {
      const v = Reflect.get(t, k, t) as unknown;
      if (typeof v !== "function") return v;
      if (k === "query")
        return async (sql: string, ...resto: unknown[]) => {
          if (patron.test(sql)) {
            cortadas.push(Array.isArray(resto[0]) ? resto[0] : []);
            throw Object.assign(new Error("terminating connection due to administrator command"), {
              code: "57P01",
            });
          }
          return await (v as (...a: unknown[]) => Promise<unknown>).call(t, sql, ...resto);
        };
      if (k === "transaction")
        return (fn: (tx: object) => unknown) =>
          (v as (f: (tx: object) => unknown) => unknown).call(t, (tx: object) =>
            fn(queCortaEn(tx, patron, cortadas)),
          );
      return (v as (...a: unknown[]) => unknown).bind(t);
    },
  });
}

/** La app sobre una base migrada cuya conexión de Better Auth se corta en las consultas que calzan. */
async function appQueCortaEn(patron: RegExp, cortadas: unknown[][] = []) {
  const entorno = entornoDePrueba();
  const pg = await baseMigrada();
  await pg.query("select portero.poner_llave($1)", [resumen(entorno.PORTERO_LLAVE)]);
  const conexion = await conexionPGlite(pg);
  const app = crearApp({
    entorno,
    conexion: {
      ...conexion,
      autenticacion: drizzlePGlite({ client: queCortaEn(pg, patron, cortadas), schema: esquema }),
    },
  });
  return { pg, app };
}

describe("con la conexión cortada al crear la cuenta", () => {
  // La base corta la conexión (57P01, como al reiniciarse) justo en la
  // consulta que crea la cuenta: el resto anda.
  let pg: PGlite;
  let app: ReturnType<typeof crearApp>;

  beforeAll(async () => {
    ({ pg, app } = await appQueCortaEn(/^insert into "control"\."cuenta"/));
  });
  afterAll(async () => {
    await pg?.close();
  });

  it("RF-TAL-16: entrar no deja en el registro el correo, el nombre ni la foto de la persona", async () => {
    const p = perfil({ name: "Rosa Quispe Mamani" });
    await pg.exec("reset role");
    await permitirAlta((q, v) => pg.query(q, v), p.email);
    await pg.exec("set role coddvisor_autenticacion");
    const r = await new Navegador(app).entrar(google, p);
    expect(r.status).toBe(302);
    expect(elRegistro()).not.toContain(p.email);
    expect(elRegistro()).not.toContain(p.name);
    expect(elRegistro()).not.toContain("example.invalid/foto.png");
  });
});

describe("con la conexión cortada al buscar a la persona por su identificador de Google", () => {
  // La base corta la conexión en toda consulta a control.proveedor_cuenta, la
  // primera que lleva el sub de Google. Antes la prueba entraba con un pase de
  // Google suelto (idToken) y la base caída; esa puerta está cerrada
  // (RF-TAL-01, pase-suelto.test.ts) y se entra por el flujo con código.
  const cortadas: unknown[][] = [];
  let pg: PGlite;
  let app: ReturnType<typeof crearApp>;

  beforeAll(async () => {
    ({ pg, app } = await appQueCortaEn(/"control"\."proveedor_cuenta"/, cortadas));
  });
  afterAll(async () => {
    await pg?.close();
  });

  it("RF-TAL-16: entrar con Google no deja en el registro el identificador de la persona en Google", async () => {
    const p = perfil();
    await pg.exec("reset role");
    await permitirAlta((q, v) => pg.query(q, v), p.email);
    await pg.exec("set role coddvisor_autenticacion");
    const r = await new Navegador(app).entrar(google, p);
    expect(r.status).toBeGreaterThanOrEqual(300);
    // La consulta que falló llevaba el sub: si no, la prueba no probaría nada.
    expect(cortadas.flat()).toContain(p.sub);
    // control.proveedor_cuenta.id_en_proveedor: «[personal] El identificador
    // de la persona en el proveedor (el sub de Google)».
    expect(elRegistro()).not.toContain(p.sub);
  });
});
