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

  /** Una respuesta que nunca llega, o que llega y no termina; se corta solo si el pedido trae cómo. */
  const colgado = (empezo: boolean) => () => {
    const señal = pedidos.at(-1)?.opciones.signal;
    const alCortar = (cortar: (e: unknown) => void) =>
      señal?.addEventListener("abort", () => cortar(señal.reason));
    if (!empezo) return new Promise<Response>((_, rechazar) => alCortar(rechazar));
    const cuerpo = new ReadableStream({ start: (c) => alCortar((e) => c.error(e)) });
    return Promise.resolve(new Response(cuerpo, { status: 200 }));
  };

  it.each([
    ["no responde", false],
    ["empieza a responder y no termina", true],
  ])("con tope, un servidor que %s se dice como «sin red»", async (_, empezo) => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar", tope: 30 });
    respuestas.push(colgado(empezo));
    assert.deepEqual(await pedir("/api/algo"), { ok: false, estado: 0, clave: CLAVES.sinRed });
  });

  it("sin tope, el pedido sale como siempre", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(json(200, {}));
    await pedir("/api/algo");
    assert.isNull(pedidos[0]?.opciones.signal);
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

  it("RF-TAL-52: lo que viaja aparte, como un código que cambia, no hace otro intento: lleva el mismo op_id", async () => {
    const { operar } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(sinRed(), sinRed(), json(200, {}));
    const con = (rol: string, codigo: string) =>
      operar("rol:1", "/api/rol", { cuerpo: { rol }, aparte: { codigo } });
    await con("revisor", "111111");
    await con("revisor", "222222");
    await con("otro", "222222");
    const [uno, dos, tres] = pedidos.map((p) => p.cuerpo);
    assert.equal(dos?.codigo, "222222");
    assert.equal(uno?.opId, dos?.opId);
    // Si cambió lo que pide, es otro.
    assert.notEqual(dos?.opId, tres?.opId);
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

describe("RNF-SEG-01: la persona y el negocio de la pestaña", () => {
  const ENCABEZADOS = { cuenta: "x-cuenta", negocio: "x-negocio" } as const;
  const DE_LA_PESTANA = {
    otroNegocio: "prueba.otro_negocio",
    otraPersona: "prueba.otra_persona",
  } as const;
  const PANADERIA = { cuenta: "ana", negocio: "panaderia" } as const;
  const BOUTIQUE = { cuenta: "ana", negocio: "boutique" } as const;

  /** Un cliente cuya pestaña cambia cuando la prueba lo dice, y lo que avisó. */
  function conPestana(al: { cuenta: string; negocio: string | null } | null) {
    const pestana = { cual: al };
    const avisos: string[] = [];
    const cliente = crearClienteWeb({
      claves: CLAVES,
      rutaDeEntrar: "/entrar",
      pestana: {
        cual: () => pestana.cual,
        encabezados: ENCABEZADOS,
        esPublica: (ruta) => ruta.startsWith("/api/publico/"),
        esDeUnNegocio: (ruta) => !/^\/api\/(publico|mis)\//.test(ruta),
        claves: DE_LA_PESTANA,
        alNoCoincidir: (motivo) => avisos.push(motivo),
      },
    });
    return { ...cliente, pestana, avisos };
  }
  const encabezados = (i: number) => pedidos[i]?.opciones.headers;

  it("RNF-SEG-01: un pedido puede decir de qué cuenta es, aunque la pestaña no lo diga, y no dice el negocio", async () => {
    const { operar, pedir } = conPestana(null);
    respuestas.push(json(201, {}), json(200, {}));
    await operar("escribir:ana", "/api/de-la-persona", { cuerpo: {}, deLaCuenta: "ana" });
    await pedir("/api/otra-cosa");
    assert.deepEqual(encabezados(0), { "content-type": "application/json", "x-cuenta": "ana" });
    assert.deepEqual(encabezados(1), {});
  });

  it("RNF-SEG-01: un pedido puede decir también de qué negocio es", async () => {
    const { operar } = conPestana(null);
    respuestas.push(json(200, {}));
    await operar("guardar", "/api/negocio/ficha", {
      metodo: "PUT",
      cuerpo: {},
      deLaCuenta: "ana",
      delNegocio: "panaderia",
    });
    assert.deepEqual(encabezados(0), {
      "content-type": "application/json",
      "x-cuenta": "ana",
      "x-negocio": "panaderia",
    });
  });

  it("RNF-SEG-01: manda los dos cuando los sabe y ninguno cuando no", async () => {
    const c = conPestana(null);
    respuestas.push(json(200, {}), json(200, {}), json(200, {}));
    await c.pedir("/api/negocio");
    assert.deepEqual(encabezados(0), {});
    c.pestana.cual = PANADERIA;
    await c.pedir("/api/negocio");
    assert.deepEqual(encabezados(1), { "x-cuenta": "ana", "x-negocio": "panaderia" });
    await c.operar("local", "/api/locales", { cuerpo: { nombre: "Uno" } });
    assert.deepEqual(encabezados(2), {
      "content-type": "application/json",
      "x-cuenta": "ana",
      "x-negocio": "panaderia",
    });
  });

  // Quien trabaja en dos negocios ya entró y todavía no eligió: se sabe quién es, no dónde está.
  it("RNF-SEG-01: antes de elegir negocio manda solo la persona, y el 409 llega aparte igual", async () => {
    const c = conPestana({ cuenta: "ana", negocio: null });
    respuestas.push(json(200, {}), json(409, { clave: DE_LA_PESTANA.otraPersona }), json(200, {}));
    await c.pedir("/api/mis/uso", { metodo: "POST" });
    assert.deepEqual(encabezados(0), { "x-cuenta": "ana" });
    assert.isFalse((await c.pedir("/api/mis/uso", { metodo: "POST" })).ok);
    assert.deepEqual(c.avisos, ["otra_persona"]);
    c.pestana.cual = PANADERIA;
    await c.pedir("/api/negocio");
    assert.deepEqual(encabezados(2), { "x-cuenta": "ana", "x-negocio": "panaderia" });
  });

  it("RNF-SEG-01: lo público y lo de entrar salen sin ellos", async () => {
    vi.stubGlobal("window", { location: { assign: vi.fn() } });
    const c = conPestana(PANADERIA);
    respuestas.push(json(200, {}), json(200, {}), json(200, { url: "https://google.test/" }));
    await c.pedir("/api/publico/avisos");
    await c.pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    void c.entrarConGoogle("/cuenta");
    await vi.waitFor(() => assert.lengthOf(pedidos, 3));
    assert.deepEqual(encabezados(0), {});
    for (const i of [1, 2])
      assert.deepEqual(encabezados(i), { "content-type": "application/json" });
  });

  it("EX-12: «otro negocio» y «otra persona» avisan una vez, por su clave, y la respuesta llega a quien pidió", async () => {
    const c = conPestana(PANADERIA);
    respuestas.push(
      json(409, { clave: DE_LA_PESTANA.otroNegocio }),
      json(409, { clave: DE_LA_PESTANA.otraPersona }),
    );
    assert.deepEqual(await c.pedir("/api/negocio"), {
      ok: false,
      estado: 409,
      clave: DE_LA_PESTANA.otroNegocio,
    });
    assert.deepEqual(c.avisos, ["otro_negocio"]);
    const r = await c.operar("local", "/api/locales", {});
    assert.deepEqual(r, { ok: false, estado: 409, clave: DE_LA_PESTANA.otraPersona });
    assert.deepEqual(c.avisos, ["otro_negocio", "otra_persona"]);
  });

  it("EX-12: un 409 por otro motivo no avisa y renueva el número, como siempre", async () => {
    const c = conPestana(PANADERIA);
    respuestas.push(json(409, { clave: "prueba.el_aviso_cambio" }), json(200, {}));
    await c.operar("aviso:1", "/api/avisos/1", {});
    await c.operar("aviso:1", "/api/avisos/1", {});
    assert.deepEqual(c.avisos, []);
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });

  it("EX-12: el 409 de la pestaña conserva el número: el reintento no hace otro local", async () => {
    const c = conPestana(PANADERIA);
    const local = { cuerpo: { nombre: "Uno" } };
    // Quedó sin respuesta pero sí se hizo; el reintento encuentra otro negocio en la sesión.
    respuestas.push(
      sinRed(),
      json(409, { clave: DE_LA_PESTANA.otroNegocio }),
      json(200, {}),
      json(200, {}),
    );
    for (let i = 0; i < 4; i++) await c.operar("local", "/api/locales", local);
    const ids = pedidos.map((p) => p.cuerpo?.opId);
    assert.equal(ids[1], ids[0]);
    assert.equal(ids[2], ids[0]);
    // Ya respondió: lo siguiente es otro intento.
    assert.notEqual(ids[3], ids[0]);
  });

  it("RNF-SEG-01: lo pendiente de un negocio no se usa en otro, y sigue ahí al volver", async () => {
    const c = conPestana(PANADERIA);
    respuestas.push(sinRed(), json(200, {}), json(200, {}));
    await c.operar("local", "/api/locales", {});
    c.pestana.cual = BOUTIQUE;
    await c.operar("local", "/api/locales", {});
    c.pestana.cual = PANADERIA;
    await c.operar("local", "/api/locales", {});
    const ids = pedidos.map((p) => p.cuerpo?.opId);
    assert.notEqual(ids[1], ids[0]);
    assert.equal(ids[2], ids[0]);
  });

  it("EX-12: lo que quedó pendiente antes de saber en qué negocio está conserva su número", async () => {
    const c = conPestana(null);
    respuestas.push(sinRed(), json(200, {}), json(200, {}));
    await c.operar("leer:1", "/api/leer/1", {});
    c.pestana.cual = PANADERIA;
    await c.operar("leer:1", "/api/leer/1", {});
    await c.operar("leer:1", "/api/leer/1", {});
    const ids = pedidos.map((p) => p.cuerpo?.opId);
    assert.equal(ids[1], ids[0]);
    assert.notEqual(ids[2], ids[0]);
  });

  const DE_BETO = { cuenta: "beto", negocio: "panaderia" } as const;
  const mensaje = { cuerpo: { texto: "Hola" } };
  /** Manda lo mismo desde cada pestaña, en orden, y dice qué op_id llevó cada vez. */
  async function desdeCada(
    c: ReturnType<typeof conPestana>,
    ruta: string,
    pestanas: readonly (typeof PANADERIA | typeof BOUTIQUE | typeof DE_BETO | null)[],
  ) {
    const desde = pedidos.length;
    for (const pestana of pestanas) {
      c.pestana.cual = pestana;
      await c.operar(`mensaje:${ruta}`, ruta, mensaje);
    }
    return pedidos.slice(desde).map((p) => p.cuerpo?.opId);
  }

  for (const [de, ruta] of [
    ["de la persona", "/api/mis/postulaciones/1/mensajes"],
    ["público", "/api/publico/avisos/1/reportar"],
  ] as const)
    it(`RNF-DIS-03: lo ${de} conserva su número si la pestaña pasa a otro negocio, a ninguno, o vuelve`, async () => {
      const c = conPestana(null);
      respuestas.push(sinRed(), sinRed(), sinRed(), json(201, {}));
      const ids = await desdeCada(c, ruta, [PANADERIA, BOUTIQUE, null, PANADERIA]);
      assert.lengthOf(ids, 4);
      assert.lengthOf(new Set(ids), 1);
    });

  it("RNF-DIS-03: lo de un negocio conserva su número si la pestaña deja de saber cuál es y vuelve", async () => {
    const c = conPestana(null);
    respuestas.push(sinRed(), sinRed(), json(201, {}));
    const ids = await desdeCada(c, "/api/locales", [PANADERIA, null, PANADERIA]);
    assert.lengthOf(new Set(ids), 1);
  });

  it("RNF-DIS-03: y también si mientras no se sabía cuál es el servidor respondió que no", async () => {
    const c = conPestana(null);
    respuestas.push(sinRed(), json(404, { clave: "x.no_encontrado" }), json(201, {}));
    const ids = await desdeCada(c, "/api/locales", [PANADERIA, null, PANADERIA]);
    assert.lengthOf(new Set(ids), 1);
  });

  it("EX-04: si mientras no se sabía cuál es el servidor lo hizo, el número se gastó", async () => {
    const c = conPestana(null);
    respuestas.push(sinRed(), json(201, {}), json(201, {}));
    const [primero, sinSaber, despues] = await desdeCada(c, "/api/locales", [
      PANADERIA,
      null,
      PANADERIA,
    ]);
    assert.equal(sinSaber, primero);
    assert.notEqual(despues, primero);
  });

  it("RF-TAL-16, RNF-SEG-01: un pedido que dice de qué cuenta es lo dice aunque la pestaña no lo sepa", async () => {
    const c = conPestana(null);
    respuestas.push(json(200, {}));
    await c.operar("olvidarme", "/api/mis/olvidarme", { deLaCuenta: "la-de-ana" });
    assert.deepEqual(pedidos[0]?.opciones.headers, {
      "content-type": "application/json",
      "x-cuenta": "la-de-ana",
    });
  });

  // Lo que hace «Olvidar mis datos» en Mi cuenta: el servidor dice que ese número ya se usó, y la persona
  // lo acaba de confirmar. Sin soltarlo, sin saber quién es lo repetiría siempre.
  it("RF-TAL-16: tras un «pedido repetido», soltar la operación da otro número aunque no se sepa quién es", async () => {
    const c = conPestana(PANADERIA);
    const repetido = () => json(409, { clave: "x.pedido_repetido" });
    respuestas.push(sinRed(), repetido(), repetido(), json(200, {}));
    const olvidarme = () => c.operar("olvidarme", "/api/mis/olvidarme", {});
    await olvidarme();
    c.pestana.cual = null;
    await olvidarme();
    await olvidarme();
    c.olvidarOperacion("olvidarme");
    await olvidarme();
    const [primero, segundo, sinSoltar, suelto] = pedidos.map((x) => x.cuerpo?.opId);
    assert.deepEqual([segundo, sinSoltar], [primero, primero]);
    assert.notEqual(suelto, primero);
  });

  it("RNF-DIS-03: olvidar una operación olvida la de quien mira, y la de otra persona sigue", async () => {
    const c = conPestana(DE_BETO);
    respuestas.push(sinRed(), sinRed(), json(201, {}), json(201, {}));
    const invitar = () => c.operar("invitar:1", "/api/entrevistas", { cuerpo: { hora: "15:00" } });
    await invitar();
    c.pestana.cual = PANADERIA;
    await invitar();
    c.olvidarOperacion("invitar:1");
    await invitar();
    c.pestana.cual = DE_BETO;
    await invitar();
    const [deBeto, deAna, otraDeAna, reintentaBeto] = pedidos.map((x) => x.cuerpo?.opId);
    assert.notEqual(otraDeAna, deAna);
    assert.equal(reintentaBeto, deBeto);
  });

  for (const [de, ruta] of [
    ["de un negocio", "/api/mensajes/1"],
    ["de la persona", "/api/mis/postulaciones/1/mensajes"],
  ] as const) {
    it(`RNF-SEG-01: lo ${de}, tras el 409 de otra persona: quien entró no manda el número de la anterior, y ella lo conserva si vuelve`, async () => {
      const c = conPestana(null);
      respuestas.push(json(409, { clave: DE_LA_PESTANA.otraPersona }), sinRed(), json(201, {}));
      const [deAna, deBeto, otraVezAna] = await desdeCada(c, ruta, [PANADERIA, DE_BETO, PANADERIA]);
      assert.notEqual(deBeto, deAna);
      assert.equal(otraVezAna, deAna);
    });

    it(`RNF-SEG-01: lo ${de}, tras ese 409, tampoco lo hereda quien lo intenta antes de que la pestaña sepa quién es`, async () => {
      const c = conPestana(null);
      respuestas.push(json(409, { clave: DE_LA_PESTANA.otraPersona }), sinRed(), json(201, {}));
      const [deAna, sinSaber, deBeto] = await desdeCada(c, ruta, [PANADERIA, null, DE_BETO]);
      assert.notEqual(sinSaber, deAna);
      assert.equal(deBeto, sinSaber);
    });

    it(`RNF-SEG-01: lo ${de}, tras ese 409, tampoco lo hereda si antes salió otro pedido con la pestaña todavía a nombre de la anterior`, async () => {
      const c = conPestana(PANADERIA);
      respuestas.push(
        json(409, { clave: DE_LA_PESTANA.otraPersona }),
        json(200, {}),
        sinRed(),
        json(201, {}),
      );
      await c.operar("op", ruta, { cuerpo: { nombre: "Uno" } });
      await c.pedir("/api/cuenta");
      c.pestana.cual = null;
      await c.operar("op", ruta, { cuerpo: { nombre: "Uno" } });
      c.pestana.cual = PANADERIA;
      await c.operar("op", ruta, { cuerpo: { nombre: "Uno" } });
      const numeros = [0, 2, 3].map((i) => pedidos[i]?.cuerpo?.opId);
      assert.notEqual(numeros[1], numeros[0]);
      assert.equal(numeros[2], numeros[0]);
    });

    it(`RNF-SEG-01: lo ${de}, al olvidar las operaciones, tampoco queda a nombre de la última persona`, async () => {
      const c = conPestana(PANADERIA);
      respuestas.push(json(200, {}), sinRed(), json(201, {}));
      await c.pedir("/api/cuenta");
      c.pestana.cual = null;
      c.olvidarOperaciones();
      await c.operar("op", ruta, { cuerpo: { nombre: "Uno" } });
      c.pestana.cual = DE_BETO;
      await c.operar("op", ruta, { cuerpo: { nombre: "Uno" } });
      assert.equal(pedidos[2]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
    });

    it(`EX-12: lo ${de} que quedó pendiente antes de saber quién era es de la primera persona que lo reintenta, y de nadie más`, async () => {
      const c = conPestana(null);
      respuestas.push(sinRed(), sinRed(), json(201, {}));
      const [sinSaber, deAna, deBeto] = await desdeCada(c, ruta, [null, PANADERIA, DE_BETO]);
      assert.equal(deAna, sinSaber);
      assert.notEqual(deBeto, deAna);
    });
  }

  it("RNF-SEG-01: al salir u olvidar la cuenta no queda nada de ningún negocio", async () => {
    const c = conPestana(PANADERIA);
    respuestas.push(sinRed(), json(200, {}));
    await c.operar("local", "/api/locales", {});
    c.olvidarOperaciones();
    await c.operar("local", "/api/locales", {});
    assert.notEqual(pedidos[0]?.cuerpo?.opId, pedidos[1]?.cuerpo?.opId);
  });
});

describe("RF-TAL-01: un 429 que no trae clave, como el que responde el borde antes del servidor", () => {
  const html = () => () =>
    Promise.resolve(
      new Response("<!doctype html><title>429</title>", {
        status: 429,
        headers: { "content-type": "text/html" },
      }),
    );
  const conDemasiados = () =>
    crearClienteWeb({
      claves: { ...CLAVES, demasiados: "prueba.demasiados" },
      rutaDeEntrar: "/entrar",
    });

  it("RF-TAL-01: un 429 con HTML se lee «demasiados intentos», también al entrar con Google", async () => {
    const c = conDemasiados();
    respuestas.push(html(), html());
    assert.deepEqual(await c.pedir("/api/algo"), {
      ok: false,
      estado: 429,
      clave: "prueba.demasiados",
    });
    assert.equal(await c.entrarConGoogle("/mi-cuenta"), "prueba.demasiados");
  });

  it("RF-TAL-01: un 429 con clave sigue diciendo la suya, y otro estado sin clave sigue siendo «algo falló»", async () => {
    const { pedir } = conDemasiados();
    respuestas.push(json(429, { clave: "empleo.errores.otra" }), json(403, null));
    assert.equal(((await pedir("/api/algo")) as { clave: string }).clave, "empleo.errores.otra");
    assert.equal(((await pedir("/api/algo")) as { clave: string }).clave, CLAVES.algoFallo);
  });

  it("RF-TAL-01: la web que no da esa clave, la del sistema, sigue diciendo «algo falló»", async () => {
    const { pedir } = crearClienteWeb({ claves: CLAVES, rutaDeEntrar: "/entrar" });
    respuestas.push(html());
    assert.equal(((await pedir("/api/algo")) as { clave: string }).clave, CLAVES.algoFallo);
  });
});
