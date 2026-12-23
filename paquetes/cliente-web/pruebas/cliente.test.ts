// Lo que las webs piden al servidor: pedir, operar con su op_id y el viaje a
// Google. Salieron de Talento sin cambiar lo que hacen (T16 de «Entrar con
// Google»): estas pruebas dicen lo que ya hacían. Cada web le pasa con qué
// claves de texto se dicen sus errores, porque un paquete no usa un módulo.
import { afterEach, assert, beforeEach, describe, it, vi } from "vitest";
import { crearClienteWeb } from "../publico.ts";

const CLAVES = { sinRed: "prueba.sin_red", algoFallo: "prueba.algo_fallo" } as const;

interface Pedido {
  readonly ruta: string;
  readonly opciones: RequestInit;
  readonly cuerpo: Record<string, unknown> | null;
}

let pedidos: Pedido[] = [];
let respuestas: (() => Promise<Response>)[] = [];

const json = (estado: number, cuerpo: unknown) => () =>
  Promise.resolve(
    new Response(JSON.stringify(cuerpo), {
      status: estado,
      headers: { "content-type": "application/json" },
    }),
  );
const sinRed = () => () => Promise.reject(new TypeError("Failed to fetch"));

beforeEach(() => {
  pedidos = [];
  respuestas = [];
  vi.stubGlobal("fetch", (ruta: string, opciones: RequestInit) => {
    const cuerpo =
      typeof opciones.body === "string"
        ? (JSON.parse(opciones.body) as Record<string, unknown>)
        : null;
    pedidos.push({ ruta, opciones, cuerpo });
    const siguiente = respuestas.shift();
    if (!siguiente) throw new Error(`nadie preparó una respuesta para ${ruta}`);
    return siguiente();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("EX-04: pedir", () => {
  it("pide en el mismo origen, con la cookie y sin cuerpo", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(200, { hola: 1 }));
    const r = await pedir<{ hola: number }>("/api/algo");
    assert.deepEqual(r, { ok: true, estado: 200, datos: { hola: 1 } });
    const [p] = pedidos;
    assert.equal(p?.ruta, "/api/algo");
    assert.equal(p?.opciones.method, "GET");
    assert.equal(p?.opciones.credentials, "same-origin");
    assert.equal(p?.opciones.cache, "default");
    assert.deepEqual(p?.opciones.headers, {});
    assert.isNull(p?.opciones.body);
  });

  it("con cuerpo, lo manda como JSON; con sinCache, salta la caché", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(201, {}));
    await pedir("/api/algo", { metodo: "PUT", cuerpo: { a: 1 }, sinCache: true });
    const [p] = pedidos;
    assert.equal(p?.opciones.method, "PUT");
    assert.equal(p?.opciones.cache, "no-store");
    assert.deepEqual(p?.opciones.headers, { "content-type": "application/json" });
    assert.deepEqual(p?.cuerpo, { a: 1 });
  });

  it("un error llega con la clave de texto del servidor y lo que falta, solo si son textos", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(422, { clave: "empleo.errores.falta", detalle: ["nombre", 3, "rubro"] }));
    assert.deepEqual(await pedir("/api/algo"), {
      ok: false,
      estado: 422,
      clave: "empleo.errores.falta",
      detalle: ["nombre", "rubro"],
    });
  });

  it("un error sin clave, o que no es JSON, se dice con la clave de «algo falló» de la web", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(500, { mensaje: "x" }));
    respuestas.push(() => Promise.resolve(new Response("<html>", { status: 502 })));
    assert.deepEqual(await pedir("/api/algo"), {
      ok: false,
      estado: 500,
      clave: CLAVES.algoFallo,
    });
    assert.deepEqual(await pedir("/api/algo"), {
      ok: false,
      estado: 502,
      clave: CLAVES.algoFallo,
    });
  });

  it("sin red el pedido ni salió: estado 0 y la clave de «sin red» de la web", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(sinRed());
    assert.deepEqual(await pedir("/api/algo"), { ok: false, estado: 0, clave: CLAVES.sinRed });
  });
});

describe("EX-04: operar con su op_id", () => {
  it("manda el op_id dentro del cuerpo, por POST si no se dice otro método", async () => {
    const { operar } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(200, {}));
    await operar("retirar:1", "/api/retirar", { cuerpo: { motivo: "otro" } });
    const [p] = pedidos;
    assert.equal(p?.opciones.method, "POST");
    assert.equal(p?.cuerpo?.motivo, "otro");
    assert.isString(p?.cuerpo?.opId);
  });

  it("un reintento tras una falla de red lleva el mismo op_id", async () => {
    const { operar } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(sinRed(), json(200, {}));
    await operar("retirar:1", "/api/retirar", { cuerpo: { motivo: "otro" } });
    await operar("retirar:1", "/api/retirar", { cuerpo: { motivo: "otro" } });
    assert.equal(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });

  it("cualquier respuesta, buena o mala, lo renueva", async () => {
    const { operar } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(409, { clave: "x" }), json(200, {}));
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });

  it("un 5xx sin clave propia no es una respuesta: no se sabe si se hizo y lleva el mismo op_id", async () => {
    const { operar, quedoSinSaberse } = crearClienteWeb({
      claves: CLAVES,
      rutaDeEntrar: "/entrar",
    });
    respuestas.push(() => Promise.resolve(new Response("<html>", { status: 504 })), json(200, {}));
    const primera = await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    assert.equal(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
    assert.isTrue(quedoSinSaberse(primera));
  });

  it("un 503 con la clave del servidor sí es una respuesta", async () => {
    const { operar, quedoSinSaberse } = crearClienteWeb({
      claves: CLAVES,
      rutaDeEntrar: "/entrar",
    });
    respuestas.push(json(503, { clave: "x.intente_de_nuevo" }), json(200, {}));
    const primera = await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
    assert.isFalse(quedoSinSaberse(primera));
  });

  it("si cambió lo que envía, es otro intento y lleva otro op_id", async () => {
    const { operar } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(sinRed(), json(200, {}));
    await operar("retirar:1", "/api/retirar", { cuerpo: { motivo: "uno" } });
    await operar("retirar:1", "/api/retirar", { cuerpo: { motivo: "dos" } });
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });

  it("leído en qué quedó, repetir lo mismo es otra operación, y las demás pendientes siguen", async () => {
    const { operar, olvidarOperacion } = crearClienteWeb({
      claves: CLAVES,
      rutaDeEntrar: "/entrar",
    });
    respuestas.push(sinRed(), sinRed(), json(200, {}), json(200, {}));
    await operar("invitar:1", "/api/invitar", { cuerpo: {} });
    await operar("invitar:2", "/api/invitar", { cuerpo: {} });
    olvidarOperacion("invitar:1");
    await operar("invitar:1", "/api/invitar", { cuerpo: {} });
    await operar("invitar:2", "/api/invitar", { cuerpo: {} });
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[2]?.cuerpo?.opId);
    assert.equal(pedidos[1]?.cuerpo?.opId, pedidos[3]?.cuerpo?.opId);
  });

  it("al salir u olvidar la cuenta no queda ningún op_id pendiente", async () => {
    const { operar, olvidarOperaciones } = crearClienteWeb({
      claves: CLAVES,
      rutaDeEntrar: "/entrar",
    });
    respuestas.push(sinRed(), json(200, {}));
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    olvidarOperaciones();
    await operar("retirar:1", "/api/retirar", { cuerpo: {} });
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });
});

describe("EX-04: entrar con Google", () => {
  it("pide la dirección de Google sin que Better Auth redirija, y el navegador se va allá", async () => {
    const assign = vi.fn();
    vi.stubGlobal("window", { location: { assign } });
    const { entrarConGoogle } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(200, { url: "https://accounts.google.com/o/oauth2/v2/auth?x=1" }));
    const resultado = entrarConGoogle("/cuenta");
    // No vuelve: la página se va a Google.
    const gano = await Promise.race([resultado, new Promise((r) => setTimeout(r, 20, "espera"))]);
    assert.equal(gano, "espera");
    assert.deepEqual(assign.mock.calls, [["https://accounts.google.com/o/oauth2/v2/auth?x=1"]]);
    const [p] = pedidos;
    assert.equal(p?.ruta, "/api/auth/sign-in/social");
    assert.equal(p?.opciones.method, "POST");
    assert.deepEqual(p?.cuerpo, {
      provider: "google",
      callbackURL: "/cuenta",
      errorCallbackURL: "/entrar",
      disableRedirect: true,
    });
  });

  it("sin red lo dice así; una respuesta sin dirección es nuestra, no de Google", async () => {
    const { entrarConGoogle } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(sinRed(), json(200, {}), json(500, { clave: "identidad.errores.x" }));
    assert.equal(await entrarConGoogle("/cuenta"), CLAVES.sinRed);
    assert.equal(await entrarConGoogle("/cuenta"), CLAVES.algoFallo);
    assert.equal(await entrarConGoogle("/cuenta"), "identidad.errores.x");
  });

  it("vuelve con su error a la entrada que dice cada web", async () => {
    vi.stubGlobal("window", { location: { assign: vi.fn() } });
    const { entrarConGoogle } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/otra-entrada" });
    respuestas.push(json(200, { url: "https://accounts.google.com/" }));
    void entrarConGoogle("/invitacion");
    await vi.waitFor(() => assert.lengthOf(pedidos, 1));
    assert.equal(pedidos[0]?.cuerpo?.errorCallbackURL, "/otra-entrada");
    assert.equal(pedidos[0]?.cuerpo?.callbackURL, "/invitacion");
  });

  it("si la web lo pide, vuelve con su error a la misma entrada con lo que se estaba haciendo", async () => {
    vi.stubGlobal("window", { location: { assign: vi.fn() } });
    const { entrarConGoogle } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(200, { url: "https://accounts.google.com/" }));
    void entrarConGoogle("/trabajos/1?postular=1", "/entrar?aviso=1");
    await vi.waitFor(() => assert.lengthOf(pedidos, 1));
    assert.equal(pedidos[0]?.cuerpo?.callbackURL, "/trabajos/1?postular=1");
    assert.equal(pedidos[0]?.cuerpo?.errorCallbackURL, "/entrar?aviso=1");
  });
});
