// La sesión se lee una sola vez por pedido (RNF-SEG-01, RF-TAL-18; plan de R24,
// decisión 5): la comprobación de la pestaña y la ruta usan la misma lectura,
// también si cada una tiene su lector. Lo recordado cuelga del pedido: nunca
// pasa a otro pedido, a otra persona ni a otra aplicación, y lo que cambia la
// sesión dentro del pedido lo olvida.
import type { PGlite } from "@electric-sql/pglite";
import { OpenAPIHono } from "@hono/zod-openapi";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Autenticacion } from "../servidor/autenticacion.ts";
import type { BaseDeLaApp } from "../servidor/portero.ts";
import { crearPortero } from "../servidor/portero.ts";
import { atenderLaEntrada, lectorDeSesion, rutasDeIdentidad } from "../servidor/rutas.ts";
import { lectorConSuNegocio } from "../servidor/unico-negocio.ts";
import {
  autenticacionDePrueba,
  baseDeEntrada,
  baseDeLaApp,
  comoAdmin,
  cuentaDe,
  entrar,
  LLAVE_DEL_PORTERO,
  negocioDePrueba,
  ORIGEN,
  perfil,
  permitirAlta,
  SISTEMA,
} from "./apoyo.ts";
import { type GoogleFalso, iniciarGoogleFalso } from "./google-falso.ts";

let google: GoogleFalso;
let pg: PGlite;
let auth: Autenticacion;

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
  auth = autenticacionDePrueba(pg);
});

/** Una persona que entró, con la cookie de su sesión, que nace sin negocio. */
async function persona() {
  const p = perfil();
  await permitirAlta(pg, p.email);
  const cookie = (await entrar(auth, google, p)).cookieDeSesion ?? "";
  expect(cookie).not.toBe("");
  return { p, cookie, cuenta: await cuentaDe(pg, p.email) };
}
/** Los encabezados de un pedido: cada pedido trae los suyos. */
const delPedido = (cookie: string) => new Request(ORIGEN, { headers: { cookie } }).headers;
const ponerNegocio = (cuenta: string, negocio: string | null) =>
  comoAdmin(pg, () =>
    pg.query("update control.sesion set negocio_activo_id = $1 where cuenta_id = $2", [
      negocio,
      cuenta,
    ]),
  );
const cerrarSesiones = (cuenta: string) =>
  comoAdmin(pg, () =>
    pg.query("update control.sesion set estado = 'eliminado' where cuenta_id = $1", [cuenta]),
  );

describe("RNF-SEG-01: la sesión se lee una vez por pedido", () => {
  test("RNF-SEG-01: dos lectores de la misma aplicación, en el mismo pedido, hacen una sola lectura", async () => {
    const x = await persona();
    const lecturas = vi.spyOn(auth.api, "getSession");
    const pedido = delPedido(x.cookie);
    const [uno, otro] = [lectorDeSesion(auth), lectorDeSesion(auth)];
    const [a, b] = await Promise.all([uno(pedido), otro(pedido)]);
    expect(a?.cuenta).toBe(x.cuenta);
    expect(b).toEqual(a);
    expect(await uno(pedido)).toEqual(a);
    expect(lecturas).toHaveBeenCalledTimes(1);
  });

  test("RNF-SEG-01: si otra pestaña cambia de negocio en medio del pedido, sigue valiendo lo que se comprobó; el pedido siguiente ve lo nuevo", async () => {
    const x = await persona();
    const [a, b] = [await negocioDePrueba(pg, x.cuenta), await negocioDePrueba(pg, x.cuenta)];
    await ponerNegocio(x.cuenta, a);
    const pedido = delPedido(x.cookie);
    expect((await lectorDeSesion(auth)(pedido))?.negocioActivo).toBe(a);
    await ponerNegocio(x.cuenta, b);
    expect((await lectorDeSesion(auth)(pedido))?.negocioActivo).toBe(a);
    expect((await lectorDeSesion(auth)(delPedido(x.cookie)))?.negocioActivo).toBe(b);
  });

  test("RF-TAL-18: lo recordado no pasa al pedido siguiente: una sesión cerrada ya no entra", async () => {
    const x = await persona();
    const leer = lectorDeSesion(auth);
    expect((await leer(delPedido(x.cookie)))?.cuenta).toBe(x.cuenta);
    await cerrarSesiones(x.cuenta);
    expect(await leer(delPedido(x.cookie))).toBeNull();
  });

  test("RNF-SEG-01: a la vez, cada pedido lee lo de su persona; sin cookie, nada", async () => {
    const [x, y] = [await persona(), await persona()];
    const leer = lectorDeSesion(auth);
    const pedidos = [x.cookie, y.cookie, "", x.cookie].map(delPedido);
    const leidas = async () =>
      (await Promise.all(pedidos.map((h) => leer(h)))).map((s) => s?.cuenta ?? null);
    const suyas = [x.cuenta, y.cuenta, null, x.cuenta];
    expect(await leidas()).toEqual(suyas);
    expect(await leidas()).toEqual(suyas);
  });

  test("RNF-SEG-01: lo que leyó una aplicación no vale para otra en el mismo pedido", async () => {
    const x = await persona();
    const pedido = delPedido(x.cookie);
    expect((await lectorDeSesion(auth)(pedido))?.cuenta).toBe(x.cuenta);
    const sistema = autenticacionDePrueba(pg, true, SISTEMA);
    expect(await lectorDeSesion(sistema)(pedido)).toBeNull();
  });

  test("RNF-DIS-03: una lectura que falló no se recuerda", async () => {
    const x = await persona();
    const pedido = delPedido(x.cookie);
    vi.spyOn(auth.api, "getSession").mockRejectedValueOnce(new Error("la base no respondió"));
    const leer = lectorDeSesion(auth);
    await expect(leer(pedido)).rejects.toThrow("la base no respondió");
    expect((await leer(pedido))?.cuenta).toBe(x.cuenta);
  });
});

describe("RF-TAL-02: el único negocio también se busca una vez por pedido", () => {
  /** La base, contando cuántas veces se pide la lista, y si falla la primera. */
  function contada({ falla = false } = {}) {
    const real = baseDeLaApp(pg);
    const cuenta = { listas: 0 };
    const base: BaseDeLaApp = {
      enTransaccion: (fn) =>
        real.enTransaccion((tx) =>
          fn({
            consultar(sql, params) {
              if (sql.includes("identidad.negocios_de_la_cuenta()")) {
                cuenta.listas += 1;
                if (falla && cuenta.listas === 1)
                  return Promise.reject(Object.assign(new Error("tardó"), { code: "57014" }));
              }
              return tx.consultar(sql, params);
            },
          }),
        ),
    };
    return { base, cuenta };
  }
  const lector = (base: BaseDeLaApp) =>
    lectorConSuNegocio({
      base,
      portero: crearPortero(LLAVE_DEL_PORTERO),
      leer: lectorDeSesion(auth),
    });

  test("RF-TAL-02: dos lectores del mismo pedido lo buscan una vez y no anotan nada; el pedido siguiente lo busca otra vez", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const { base, cuenta } = contada();
    const pedido = delPedido(x.cookie);
    expect((await lector(base)(pedido))?.negocioActivo).toBe(negocio);
    // Aunque entretanto le den otro: es el mismo pedido.
    await negocioDePrueba(pg, x.cuenta);
    expect((await lector(base)(pedido))?.negocioActivo).toBe(negocio);
    expect(cuenta.listas).toBe(1);
    // La sesión sigue sin negocio, y con dos ya no se elige ninguno.
    expect((await lectorDeSesion(auth)(pedido))?.negocioActivo).toBeNull();
    expect((await lector(base)(delPedido(x.cookie)))?.negocioActivo).toBeNull();
    expect(cuenta.listas).toBe(2);
  });

  test("RNF-DIS-03: si la base falló al buscarlo, no se recuerda como «no tiene»", async () => {
    const x = await persona();
    const negocio = await negocioDePrueba(pg, x.cuenta);
    const { base } = contada({ falla: true });
    const pedido = delPedido(x.cookie);
    await expect(lector(base)(pedido)).rejects.toThrow("tardó");
    expect((await lector(base)(pedido))?.negocioActivo).toBe(negocio);
  });
});

describe("RNF-SEG-01: lo que cambia la sesión la olvida dentro de su propio pedido", () => {
  /** La app de Talento, que lee la sesión antes y después de cada ruta, en el mismo pedido. */
  function app() {
    const leer = lectorDeSesion(auth);
    const visto: { antes?: string | null; despues?: string | null } = {};
    const de = async (h: Headers) => {
      const s = await leer(h);
      return s === null ? "sin sesión" : s.negocioActivo;
    };
    const real = baseDeLaApp(pg);
    const a = new OpenAPIHono();
    a.use("*", async (c, next) => {
      visto.antes = await de(c.req.raw.headers);
      await next();
      visto.despues = await de(c.req.raw.headers);
    });
    a.on(["GET", "POST"], "/api/auth/*", atenderLaEntrada(auth));
    a.route(
      "/",
      rutasDeIdentidad({
        auth,
        // Aceptar una invitación es de la base: aquí la persona ya es integrante
        // y solo importa con qué negocio queda la sesión.
        base: {
          enTransaccion: (fn) =>
            real.enTransaccion((tx) =>
              fn({
                consultar: (sql, params) =>
                  sql.includes("identidad.aceptar_invitacion")
                    ? Promise.resolve([])
                    : tx.consultar(sql, params),
              }),
            ),
        },
        portero: crearPortero(LLAVE_DEL_PORTERO),
        origen: ORIGEN,
        entraASuUnicoNegocio: true,
        identificadores: {
          XA: {
            revisar: (identificador) => ({ pasa: true, identificador }),
            esDePersonaNatural: () => false,
          },
        },
        segundoPaso: { llave: "llave-del-segundo-paso-de-prueba", emisor: "Prueba" },
      }),
    );
    return { a, visto };
  }
  const pedir = (en: OpenAPIHono, ruta: string, cookie: string, cuerpo?: unknown) =>
    en.request(`${ORIGEN}${ruta}`, {
      headers: { cookie, origin: ORIGEN, "content-type": "application/json" },
      ...(cuerpo === undefined ? {} : { method: "POST", body: JSON.stringify(cuerpo) }),
    });

  test("RF-TAL-02: elegir, aceptar una invitación, abrir un negocio y entrar al único", async () => {
    const x = await persona();
    const [m, n] = [await negocioDePrueba(pg, x.cuenta), await negocioDePrueba(pg, x.cuenta)];
    const { a, visto } = app();

    expect((await pedir(a, "/api/sesion/negocio", x.cookie, { negocioId: m })).status).toBe(200);
    expect(visto).toEqual({ antes: null, despues: m });

    const codigo = `${n}.${"A".repeat(43)}`;
    expect((await pedir(a, "/api/invitaciones/aceptar", x.cookie, { codigo })).status).toBe(200);
    expect(visto).toEqual({ antes: m, despues: n });

    const abierto = await pedir(a, "/api/negocios", x.cookie, {
      opId: crypto.randomUUID(),
      nombre: "Bodega de Prueba",
      empresa: { identificadorTributario: `x-${crypto.randomUUID()}`, paisCodigo: "XA" },
      local: {
        nombre: "Local principal",
        direccion: "Calle de Prueba 123",
        distrito: "Distrito de Prueba",
        zonaHoraria: "UTC",
      },
    });
    expect(abierto.status, await abierto.clone().text()).toBe(201);
    const { negocioId } = (await abierto.json()) as { negocioId: string };
    expect(visto).toEqual({ antes: n, despues: negocioId });

    const y = await persona();
    const suyo = await negocioDePrueba(pg, y.cuenta);
    expect((await pedir(a, "/api/cuenta", y.cookie)).status).toBe(200);
    expect(visto).toEqual({ antes: null, despues: suyo });
  });

  test("RNF-SEG-01: salir", async () => {
    const x = await persona();
    const { a, visto } = app();
    expect((await pedir(a, "/api/auth/sign-out", x.cookie, {})).status).toBe(200);
    expect(visto).toEqual({ antes: null, despues: "sin sesión" });
  });
});
