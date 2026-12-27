// Talento en el repartidor (R9, T36 y T37; decisiones 3 y 17 del plan de
// arquitectura/talento/rondas/r9-entorno-de-prueba): el mismo código del repartidor
// atiende talento.coddvisor.com como un Worker aparte, con su dirección, su
// función «talento», su región y su secreto, todos tomados del entorno del Worker.
// No hay dirección provisional: la que atiende es la que dice la variable, y
// cualquier otra responde que no existe.
//
// Un Worker es del panel o de Talento, nunca los dos: el panel (app.coddvisor.com)
// y su servicio pasan a ser opcionales, y Talento no pide ninguna de sus variables
// (ni su freno de la búsqueda de la comunidad). Estas pruebas no tocan las de hoy
// (repartidor.test.ts, comunidad.test.ts y gestion.test.ts), que siguen pasando
// igual: sin variables de Talento, el Worker es el de antes.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, ERRORES, ERRORES_DE_TALENTO, FRENOS_DE_TALENTO, LIMITES_DEL_REPARTIDOR, pedirLaCopia, repartir, SEGURIDAD_DE_LAS_PAGINAS, SIN_GUARDAR_EN_EL_CAMINO, SOLO_CON_CIFRADO, TIPO_DEL_PROBLEMA,
  VARIABLES, type EntornoDelRepartidor, type Freno,
} from "../publico.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const FUNCION = `https://${PROYECTO}.supabase.co/functions/v1/talento`;
const SECRETO = "t".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const DIRECCION = "talento.coddvisor.test";
const WEB = `https://${DIRECCION}`;
/** Una región con la forma de las de AWS: el Worker no conoce ninguna región de memoria. */
const REGION = "xx-ejemplo-9";
const IP = "203.0.113.7";
const NAVEGACION = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

const PAGINA = "<!doctype html><title>Talento</title>";

interface Montaje {
  readonly env: Record<string, unknown>;
  readonly funcion: Request[];
  readonly paginas: string[];
  readonly claves: string[];
  readonly clavesDeEntrar: string[];
  readonly anotado: string[];
  readonly pedir: (pedido: Request) => Promise<Response>;
}

/**
 * El Worker de Talento como lo arma el despliegue: los archivos fijos de la web
 * (Cloudflare responde la página de entrada a toda dirección que no es un archivo,
 * como pide una web de una sola página), el freno de /api y las cuatro variables
 * de Talento. Nada del panel.
 */
function montar({ responde = (): Promise<Response> => Promise.resolve(Response.json({ ok: true })), pasan = Number.POSITIVE_INFINITY, entran = Number.POSITIVE_INFINITY, cambios = {} as Record<string, unknown> } = {}): Montaje {
  const funcion: Request[] = [];
  const paginas: string[] = [];
  const claves: string[] = [];
  const anotado: string[] = [];
  const clavesDeEntrar: string[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch(p: Request): Promise<Response> {
        paginas.push(new URL(p.url).pathname);
        return Promise.resolve(new Response(p.method === "HEAD" ? null : PAGINA, { headers: { "content-type": "text/html; charset=utf-8" } }));
      },
    },
    [VARIABLES.frenoDeLaApi]: { limit: ({ key }: { key: string }) => { claves.push(key); return Promise.resolve({ success: claves.length <= pasan }); } } satisfies Freno,
    // Cuenta por clave, como el de Cloudflare: cada conexión tiene su tope.
    [VARIABLES.frenoDeEntrar]: { limit: ({ key }: { key: string }) => { clavesDeEntrar.push(key); return Promise.resolve({ success: clavesDeEntrar.filter((c) => c === key).length <= entran }); } } satisfies Freno,
    [VARIABLES.talento]: DIRECCION,
    [VARIABLES.funcionDeTalento]: FUNCION,
    [VARIABLES.regionDeTalento]: REGION,
    [VARIABLES.secretoDeTalento]: SECRETO,
    ...cambios,
  };
  const opciones = {
    anotar: (mensaje: string): void => { anotado.push(mensaje); },
    pedirALaFuncion: (p: Request): Promise<Response> => { funcion.push(p); return responde(); },
  };
  return { env, funcion, paginas, claves, clavesDeEntrar, anotado, pedir: (p) => repartir(p, env as EntornoDelRepartidor, opciones) };
}

/** Lo que trae un problema del Worker: su estado, la clave de su texto y su tipo. */
async function problemaDe(r: Response): Promise<{ estado: number; clave: unknown; tipo: string | null }> {
  const cuerpo = await r.json() as { clave?: unknown; status?: unknown };
  assert.equal(cuerpo.status, r.status, "el problema dice su estado");
  return { estado: r.status, clave: cuerpo.clave, tipo: r.headers.get("content-type") };
}

describe("RNF-SEG-01, RNF-PRI-04: /api de Talento va a su función, con su secreto y su región", () => {
  it("RNF-SEG-01: manda el camino y la consulta a la función «talento», con la región, el secreto y la IP, y el cuerpo tal cual", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`${WEB}/api/avisos?pagina=2`, {
      method: "POST",
      headers: { "cf-connecting-ip": IP, cookie: "__Host-coddvisor-sesion=abc", "content-type": "application/json" },
      body: JSON.stringify({ titulo: "Cajera" }),
    }));
    assert.equal(r.status, 200);
    assert.equal(m.funcion.length, 1);
    const p = m.funcion[0] as Request;
    assert.equal(p.url, `${FUNCION}/api/avisos?pagina=2`);
    assert.equal(p.method, "POST");
    assert.equal(p.headers.get(ENCABEZADOS.region), REGION);
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.ip), IP);
    assert.equal(p.headers.get("cookie"), "__Host-coddvisor-sesion=abc");
    assert.equal(await p.text(), JSON.stringify({ titulo: "Cajera" }));
    assert.equal(p.redirect, "manual", "una redirección la sigue el navegador, no el Worker");
  });

  it("RNF-SEG-01: reemplaza lo que la persona mande del contrato (el secreto, la IP, la región y el reloj), nunca le suma", async () => {
    const m = montar();
    await m.pedir(new Request(`${WEB}/api/avisos`, {
      headers: { "cf-connecting-ip": IP, [ENCABEZADOS.ip]: "198.51.100.99", [ENCABEZADOS.secreto]: "otro", [ENCABEZADOS.region]: "us-east-1", [ENCABEZADOS.reloj]: "copia-de-las-guias" },
    }));
    const p = m.funcion[0] as Request;
    assert.equal(p.headers.get(ENCABEZADOS.ip), IP);
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.region), REGION);
    assert.equal(p.headers.has(ENCABEZADOS.reloj), false);
  });

  it("RNF-SEG-01: sin IP de Cloudflare, la función recibe «sin-ip» y no la que la persona mande", async () => {
    const m = montar();
    await m.pedir(new Request(`${WEB}/api/avisos`, { headers: { [ENCABEZADOS.ip]: "198.51.100.99" } }));
    assert.equal((m.funcion[0] as Request).headers.get(ENCABEZADOS.ip), "sin-ip");
  });

  it("RNF-SEG-01: el freno cuenta por la red /64 de una IPv6, pero la función recibe la IP entera", async () => {
    const m = montar();
    await m.pedir(new Request(`${WEB}/api/avisos`, { headers: { "cf-connecting-ip": "2001:db8:1:2:3:4:5:6" } }));
    assert.deepEqual(m.claves, ["2001:0db8:0001:0002::/64"]);
    assert.equal((m.funcion[0] as Request).headers.get(ENCABEZADOS.ip), "2001:db8:1:2:3:4:5:6");
  });

  it("RNF-SEG-01: el parámetro con que Supabase elige la región no llega a la función, escrito como sea; lo demás sí", async () => {
    const m = montar();
    await m.pedir(new Request(`${WEB}/api/avisos?forceFunctionRegion=us-east-1&FORCEfunctionregion=x&q=1`));
    assert.equal((m.funcion[0] as Request).url, `${FUNCION}/api/avisos?q=1`);
  });

  it("RNF-SEG-01: un HEAD se le pide a la función como GET, y sale sin cuerpo", async () => {
    const m = montar({ responde: () => Promise.resolve(new Response("cuerpo")) });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`, { method: "HEAD" }));
    assert.equal((m.funcion[0] as Request).method, "GET");
    assert.equal(r.status, 200);
    assert.equal(await r.text(), "");
  });

  it("RNF-SEG-01: lo que responde sale sin guardarse en el camino, con cifrado obligado y sin buscadores; las cookies de otro dominio no pasan", async () => {
    const respuesta = new Response("{}", { headers: { "cache-control": "public, s-maxage=600", "cdn-cache-control": "max-age=600", "surrogate-control": "max-age=600" } });
    respuesta.headers.append("set-cookie", "__cf_bm=zzz; Domain=supabase.co; Path=/; HttpOnly");
    respuesta.headers.append("set-cookie", "__Host-coddvisor-sesion=abc; Path=/; Secure; HttpOnly");
    const m = montar({ responde: () => Promise.resolve(respuesta) });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`));
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
    for (const nombre of ["cdn-cache-control", "cloudflare-cdn-cache-control", "surrogate-control"]) assert.equal(r.headers.has(nombre), false, nombre);
    assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(r.headers.getSetCookie(), ["__Host-coddvisor-sesion=abc; Path=/; Secure; HttpOnly"]);
  });

  it("RNF-SEG-01: lo que Supabase agrega (su proyecto, su región, su versión, los números del pedido) no sale a la persona, ni uno nuevo con la misma forma; lo del servidor sí", async () => {
    // Los que traía una respuesta de la función el 22-dic-2026 (revisión de seguridad).
    const vistos = ["sb-project-ref", "sb-request-id", "sb-gateway-version", "x-deno-execution-id", "x-served-by", "x-sb-edge-region", "endpoint-load-metrics"];
    const nuevos = ["sb-otro", "x-sb-otro", "x-deno-otro"];
    const deSupabase = [...vistos, ...nuevos];
    const para = (estado: number): Promise<Response> => Promise.resolve(Response.json({ ok: estado < 400 }, {
      status: estado,
      headers: { ...Object.fromEntries(deSupabase.map((nombre) => [nombre, "x"])), vary: "accept-encoding" },
    }));
    for (const estado of [200, 404]) {
      const m = montar({ responde: () => para(estado) });
      const r = await m.pedir(new Request(`${WEB}/api/talento/publico/catalogos`));
      assert.equal(r.status, estado);
      for (const nombre of deSupabase) assert.equal(r.headers.has(nombre), false, `${String(estado)}: ${nombre}`);
      assert.equal(r.headers.get("content-type"), "application/json");
      assert.equal(r.headers.get("vary"), "accept-encoding");
      assert.deepEqual(await r.json(), { ok: estado < 400 });
    }
  });

  it("RNF-SEG-01: sin cifrar, /api va a la misma dirección por https sin leer nada", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`http://${DIRECCION}/api/avisos?q=1`, { method: "POST", body: "x" }));
    assert.equal(r.status, 308);
    assert.equal(r.headers.get("location"), `${WEB}/api/avisos?q=1`);
    assert.equal(m.funcion.length, 0);
    assert.equal(m.claves.length, 0);
  });
});

// Revisión de seguridad del 22-dic-2026: el Worker reenviaba el cuerpo de
// Talento sin tope, y el servidor lo leía entero antes de responder. Ahora
// corta en el mismo largo que el servidor (LARGO_MAXIMO_DEL_CUERPO), y la
// función no recibe lo que no leería.
describe("RNF-DIS-03: /api de Talento no lee ni reenvía un cuerpo más largo que el tope del servidor", () => {
  const TOPE = LIMITES_DEL_REPARTIDOR.largoMaximoDelPedidoDeTalento;
  const enviar = (cuerpo: RequestInit["body"], encabezados: Readonly<Record<string, string>> = {}): Request =>
    new Request(`${WEB}/api/talento/visitas`, {
      method: "POST",
      headers: { "cf-connecting-ip": IP, "content-type": "application/json", ...encabezados },
      body: cuerpo,
      duplex: "half",
    } as RequestInit);

  it("RNF-DIS-03: un byte más que el tope no llega a la función: 413 con «revise los datos», sin guardarse en el camino y sin buscadores", async () => {
    const m = montar();
    const r = await m.pedir(enviar("x".repeat(TOPE + 1)));
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
    assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(await problemaDe(r), { estado: 413, clave: ERRORES_DE_TALENTO.largo, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(m.funcion.length, 0);
  });

  it("RNF-DIS-03: un cuerpo justo del tope llega entero a la función", async () => {
    const m = montar();
    const r = await m.pedir(enviar("x".repeat(TOPE)));
    assert.equal(r.status, 200);
    assert.equal((await (m.funcion[0] as Request).text()).length, TOPE);
  });

  const trozo = 16 * 1024;
  for (const [nombre, encabezados, comoMucho] of [
    ["con un largo declarado falso", { "content-length": "10" }, TOPE + trozo],
    ["sin largo declarado", {}, TOPE + trozo],
    ["con su largo declarado de más", { "content-length": String(20 * TOPE) }, 0],
  ] as const) {
    it(`RNF-DIS-03: un cuerpo por partes ${nombre} se corta apenas pasa el tope (lee ${comoMucho === 0 ? "nada" : "el tope y un trozo, como mucho"})`, async () => {
      const total = 20 * TOPE;
      let entregados = 0;
      const cuerpo = new ReadableStream<Uint8Array>({
        pull(control) {
          if (entregados * trozo >= total) {
            control.close();
            return;
          }
          entregados += 1;
          control.enqueue(new Uint8Array(trozo));
        },
      }, { highWaterMark: 0 });
      const m = montar();
      const r = await m.pedir(enviar(cuerpo, encabezados));
      assert.equal(r.status, 413);
      assert.equal(m.funcion.length, 0);
      assert.ok(entregados * trozo <= comoMucho, `leyó ${String(entregados)} trozos`);
    });
  }

  it("RNF-DIS-03: un cuerpo que se corta a mitad de la lectura no tumba al Worker: 400 con «revise los datos», y el registro solo lleva el nombre del error", async () => {
    let entregados = 0;
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        entregados += 1;
        if (entregados > 2) control.error(new TypeError("la conexión se cortó con 1.2.3.4"));
        else control.enqueue(new Uint8Array(1024));
      },
    }, { highWaterMark: 0 });
    const m = montar();
    const r = await m.pedir(enviar(cuerpo));
    assert.deepEqual(await problemaDe(r), { estado: 400, clave: ERRORES_DE_TALENTO.largo, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
    assert.equal(m.funcion.length, 0);
    assert.equal(m.anotado.length, 1);
    assert.match(m.anotado[0] ?? "", /TypeError/);
    assert.doesNotMatch(m.anotado[0] ?? "", /1\.2\.3\.4|se cortó/);
  });

  it("RNF-DIS-03: un POST sin cuerpo llega sin cuerpo, como antes", async () => {
    const m = montar();
    const r = await m.pedir(enviar(null));
    assert.equal(r.status, 200);
    assert.equal((m.funcion[0] as Request).body, null);
  });
});

describe("RNF-SEG-01: las páginas de Talento y el noindex hasta abrir", () => {
  it("RNF-SEG-01: la raíz y cualquier página salen de los archivos fijos, con la política de seguridad, el cifrado obligado y noindex; ninguna llega a la función ni al freno", async () => {
    const m = montar();
    for (const camino of ["/", "/avisos/12/editar", "/entrar"]) {
      const r = await m.pedir(new Request(`${WEB}${camino}`, { headers: { accept: NAVEGACION } }));
      assert.equal(r.status, 200, camino);
      assert.equal(await r.text(), PAGINA, camino);
      assert.equal(r.headers.get("x-robots-tag"), "noindex", camino);
      assert.equal(r.headers.get("content-security-policy"), SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"], camino);
      assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"], camino);
    }
    assert.equal(m.funcion.length, 0);
    assert.equal(m.claves.length, 0);
  });

  it("RNF-SEG-01: «/api» sin lo que sigue no es de la función: es una página más de la web", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`${WEB}/api`));
    assert.equal(r.status, 200);
    assert.equal(m.funcion.length, 0);
  });
});

// Cada archivo que arma la web lleva la huella de su contenido en el nombre
// (nombre-HUELLA.ext en /assets/): si cambia, cambia de dirección. El navegador
// puede quedarse con él y no volver a preguntar.
describe("RF-TAL-27: el programa, los estilos y las letras se guardan en el celular", () => {
  const PARA_SIEMPRE = "public, max-age=31536000, immutable";
  /** Archivos fijos que responden como Cloudflare: el que no está, con la página de entrada y 200. */
  const conArchivos = (archivos: Readonly<Record<string, readonly [number, string]>>) => montar({ cambios: {
    [VARIABLES.paginas]: {
      fetch(p: Request): Promise<Response> {
        const [estado, tipo] = archivos[new URL(p.url).pathname] ?? [200, "text/html; charset=utf-8"];
        return Promise.resolve(new Response(p.method === "HEAD" || estado === 304 ? null : new Uint8Array([1]), { status: estado, headers: tipo === "" ? {} : { "content-type": tipo } }));
      },
    },
  } });
  const HUELLADOS: ReadonlyArray<readonly [string, string]> = [
    ["/assets/index-BvX3k_9a.js", "application/javascript"],
    ["/assets/index-D-4fQ2Lm.css", "text/css; charset=utf-8"],
    ["/assets/space-grotesk-latin-Ck1a0bZz.woff2", "font/woff2"],
  ];

  it("RF-TAL-27: un archivo con huella sale para guardarse un año sin volver a preguntar, con su seguridad y noindex", async () => {
    const m = conArchivos(Object.fromEntries(HUELLADOS.map(([camino, tipo]) => [camino, [200, tipo] as const])));
    for (const [camino] of HUELLADOS) {
      for (const method of ["GET", "HEAD"]) {
        const r = await m.pedir(new Request(`${WEB}${camino}`, { method }));
        assert.equal(r.headers.get("cache-control"), PARA_SIEMPRE, `${method} ${camino}`);
        assert.equal(r.headers.get("x-robots-tag"), "noindex", camino);
        assert.equal(r.headers.get("content-security-policy"), SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"], camino);
        assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"], camino);
      }
    }
  });

  // Quien ya tenía el archivo guardado con no-cache pregunta por él con su
  // condición. Un 304 le dejaría la orden vieja (RFC 9111, 3.2): recibe el
  // archivo entero una vez, con la orden nueva.
  it("RF-TAL-27: quien ya tenía un archivo con huella lo recibe entero una vez y también lo guarda un año", async () => {
    const m = montar({ cambios: {
      [VARIABLES.paginas]: {
        fetch(p: Request): Promise<Response> {
          const condicional = p.headers.has("if-none-match") || p.headers.has("if-modified-since");
          return Promise.resolve(new Response(condicional ? null : new Uint8Array([1]), { status: condicional ? 304 : 200, headers: { "content-type": "font/woff2" } }));
        },
      },
    } });
    const condiciones = { "if-none-match": "\"abc\"", "if-modified-since": "Mon, 01 Dec 2025 00:00:00 GMT" };
    const con = await m.pedir(new Request(`${WEB}/assets/space-grotesk-latin-Ck1a0bZz.woff2`, { headers: condiciones }));
    assert.equal(con.status, 200);
    assert.equal(con.headers.get("cache-control"), PARA_SIEMPRE);
    // Lo que no lleva huella sigue preguntando como antes.
    const sin = await m.pedir(new Request(`${WEB}/compartir.png`, { headers: condiciones }));
    assert.equal(sin.status, 304);
    assert.equal(sin.headers.get("cache-control"), SEGURIDAD_DE_LAS_PAGINAS["cache-control"]);
  });

  it("RF-TAL-27: una huella vieja, que ya no existe y responde la página de entrada con 200, no se guarda como si fuera el archivo", async () => {
    const m = conArchivos({});
    const r = await m.pedir(new Request(`${WEB}/assets/index-ViejaXyz.js`));
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), SEGURIDAD_DE_LAS_PAGINAS["cache-control"]);
  });

  it("RF-TAL-27: tampoco lo que no se sirvió entero (304, 404), lo que no lleva huella ni lo de fuera de /assets/", async () => {
    const casos: ReadonlyArray<readonly [string, number, string]> = [
      ["/assets/index-BvX3k_9a.js", 304, ""],
      ["/assets/index-BvX3k_9a.js", 404, "text/plain"],
      ["/assets/logo.svg", 200, "image/svg+xml"],
      ["/assets/index-BvX3k_9a.js", 200, ""],
      ["/compartir.png", 200, "image/png"],
      ["/otra/index-BvX3k_9a.js", 200, "application/javascript"],
    ];
    for (const [camino, estado, tipo] of casos) {
      const r = await conArchivos({ [camino]: [estado, tipo] }).pedir(new Request(`${WEB}${camino}`));
      assert.equal(r.status, estado, camino);
      assert.equal(r.headers.get("cache-control"), SEGURIDAD_DE_LAS_PAGINAS["cache-control"], `${camino} ${String(estado)} ${tipo}`);
    }
  });
});

describe("RNF-SEG-01: la dirección sale del entorno, y no hay ninguna provisional", () => {
  it("RNF-SEG-01: solo se atiende la dirección que dice la variable; otra, incluida una workers.dev, responde que no existe sin llamar a nadie", async () => {
    const m = montar();
    for (const otra of ["app.coddvisor.test", "coddvisor-talento.ejemplo.workers.dev", "comunidad.coddvisor.test"]) {
      for (const camino of ["/", "/api/avisos"]) {
        const r = await m.pedir(new Request(`https://${otra}${camino}`));
        assert.equal(r.status, 404, `${otra}${camino}`);
        assert.deepEqual(await r.json(), { error: ERRORES.noExiste });
      }
    }
    assert.equal(m.funcion.length, 0);
    assert.equal(m.paginas.length, 0);
    assert.equal(m.claves.length, 0);
    assert.ok(m.anotado.length > 0, "lo anota");
    assert.ok(!m.anotado.join("\n").includes(DIRECCION), "sin escribir el valor de la variable");
  });

  it("RNF-SEG-01: cambiar la variable cambia la dirección que se atiende: la de antes ya no existe", async () => {
    const m = montar({ cambios: { [VARIABLES.talento]: "talento.otro.test" } });
    assert.equal((await m.pedir(new Request("https://talento.otro.test/"))).status, 200);
    assert.equal((await m.pedir(new Request(`${WEB}/`))).status, 404);
  });
});

describe("RNF-SEG-01: cuando algo falla, nunca la página de error de Cloudflare ni un JSON a una persona", () => {
  it("RNF-SEG-01: si el freno corta, 429 con la clave de su texto y cuánto esperar; la función no se llama", async () => {
    const m = montar({ pasan: 0 });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`, { headers: { "cf-connecting-ip": IP } }));
    assert.deepEqual(await problemaDe(r), { estado: 429, clave: ERRORES_DE_TALENTO.demasiados, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
    assert.equal(m.funcion.length, 0);
  });

  it("RNF-SEG-01: si el freno mismo falla, 503 con la clave de «sin servidor»; la función no se llama", async () => {
    const m = montar({ cambios: { [VARIABLES.frenoDeLaApi]: { limit: () => Promise.reject(new Error("freno caído con datos de alguien")) } } });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`));
    assert.deepEqual(await problemaDe(r), { estado: 503, clave: ERRORES_DE_TALENTO.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(m.funcion.length, 0);
    assert.ok(!m.anotado.join("\n").includes("datos de alguien"), "el registro lleva el nombre del error, no su mensaje");
  });

  it("RNF-SEG-01: si la función no responde, 502 con la clave de «sin servidor», y el registro solo lleva el nombre del error", async () => {
    const m = montar({ responde: () => Promise.reject(new TypeError("conexión con la cookie de alguien")) });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`));
    assert.deepEqual(await problemaDe(r), { estado: 502, clave: ERRORES_DE_TALENTO.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    const anotado = m.anotado.join("\n");
    assert.ok(anotado.includes("TypeError"), anotado);
    assert.ok(!anotado.includes("cookie de alguien"), anotado);
  });

  it("RNF-SEG-01: si en su lugar responde Supabase con una falla (500 o más, sin ser un problema del servidor), 'sin servidor' con ese estado; un problema del servidor pasa como vino", async () => {
    const supabase = montar({ responde: () => Promise.resolve(new Response("<html>boom</html>", { status: 546, headers: { "content-type": "text/html" } })) });
    const r = await supabase.pedir(new Request(`${WEB}/api/avisos`));
    assert.deepEqual(await problemaDe(r), { estado: 546, clave: ERRORES_DE_TALENTO.sinServidor, tipo: TIPO_DEL_PROBLEMA });

    const propio = montar({ responde: () => Promise.resolve(new Response(JSON.stringify({ clave: "talento.errores.consulta_ruc_caida", status: 503 }), { status: 503, headers: { "content-type": `${TIPO_DEL_PROBLEMA}; charset=utf-8` } })) });
    const s = await propio.pedir(new Request(`${WEB}/api/avisos`));
    assert.equal(s.status, 503);
    assert.equal((await s.json() as { clave: string }).clave, "talento.errores.consulta_ruc_caida");
  });

  it("RNF-SEG-01: a una navegación (la vuelta de Google) que falla, la lleva a la web en vez de mostrarle un JSON", async () => {
    const m = montar({ responde: () => Promise.reject(new TypeError("x")) });
    const r = await m.pedir(new Request(`${WEB}/api/auth/callback/google?code=x`, { headers: { accept: NAVEGACION } }));
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), "/");
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
  });
});

describe("RNF-SEG-01: un Worker incompleto no reenvía nada y dice qué falta, sin ningún valor", () => {
  const FALTAS: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    [VARIABLES.talento, { [VARIABLES.talento]: "" }],
    [VARIABLES.funcionDeTalento, { [VARIABLES.funcionDeTalento]: "" }],
    [VARIABLES.funcionDeTalento, { [VARIABLES.funcionDeTalento]: FUNCION.replace("https:", "http:") }],
    [VARIABLES.regionDeTalento, { [VARIABLES.regionDeTalento]: "" }],
    [VARIABLES.regionDeTalento, { [VARIABLES.regionDeTalento]: "no es una región" }],
    [VARIABLES.secretoDeTalento, { [VARIABLES.secretoDeTalento]: "corto" }],
    [VARIABLES.paginas, { [VARIABLES.paginas]: undefined }],
    [VARIABLES.frenoDeLaApi, { [VARIABLES.frenoDeLaApi]: undefined }],
    // Sin el freno de entrar, dice que falta (R32).
    [VARIABLES.frenoDeEntrar, { [VARIABLES.frenoDeEntrar]: undefined }],
  ];
  for (const [falta, cambio] of FALTAS) {
    it(`RNF-SEG-01: con ${falta} mal puesta, 503 «interno» en la web y en /api, y el registro la nombra`, async () => {
      const m = montar({ cambios: cambio });
      for (const camino of ["/", "/api/avisos"]) {
        const r = await m.pedir(new Request(`${WEB}${camino}`, { headers: { "cf-connecting-ip": IP } }));
        assert.equal(r.status, 503, camino);
        assert.deepEqual(await r.json(), { error: ERRORES.interno });
      }
      assert.equal(m.funcion.length, 0);
      const anotado = m.anotado.join("\n");
      assert.ok(anotado.includes(falta), anotado);
      for (const valor of [SECRETO, FUNCION, PROYECTO]) assert.ok(!anotado.includes(valor), "el registro no lleva ningún valor");
    });
  }

  // Revisión de seguridad de la solicitud 651 (22-dic-2026): con un salto de línea
  // adentro, armar los encabezados para la función lanzaba un TypeError, y el
  // Worker caía en cada pedido a /api (en Node, también con una letra que no cabe
  // en un byte). Cuenta como un secreto que falta.
  it("RNF-SEG-01: con un secreto de Talento con algo que no es una letra visible de ASCII, 503 «interno» en la web y en /api, y el registro lo nombra sin su valor", async () => {
    for (const secreto of [`${SECRETO}\n${SECRETO}`, `${SECRETO}\u20ac`]) {
      const m = montar({ cambios: { [VARIABLES.secretoDeTalento]: secreto } });
      for (const camino of ["/", "/api/avisos"]) {
        const r = await m.pedir(new Request(`${WEB}${camino}`, { headers: { "cf-connecting-ip": IP } }));
        assert.equal(r.status, 503, camino);
        assert.deepEqual(await r.json(), { error: ERRORES.interno });
      }
      assert.equal(m.funcion.length, 0);
      const anotado = m.anotado.join("\n");
      assert.ok(anotado.includes(VARIABLES.secretoDeTalento), anotado);
      assert.ok(!anotado.includes(SECRETO), "el registro no lleva su valor");
    }
  });

  it("RNF-SEG-01: un Worker no es del panel y de Talento a la vez: con las variables de los dos, 503 y lo dice", async () => {
    const m = montar({ cambios: {
      [VARIABLES.funcion]: "https://tsrqponmlkjihgfedcba.supabase.co/functions/v1/servicio", [VARIABLES.region]: REGION,
      [VARIABLES.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto), [VARIABLES.panel]: "app.coddvisor.test",
      [VARIABLES.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) },
    } });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`));
    assert.equal(r.status, 503);
    assert.equal(m.funcion.length, 0);
    assert.ok(m.anotado.join("\n").includes(VARIABLES.talento), m.anotado.join("\n"));
  });

  it("RNF-SEG-01: el reloj de la copia de las guías no hace nada en el Worker de Talento ni se queja", async () => {
    const anotado: string[] = [];
    const pedidos: Request[] = [];
    await pedirLaCopia(montar().env as EntornoDelRepartidor, { anotar: (m) => { anotado.push(m); }, pedirALaFuncion: (p) => { pedidos.push(p); return Promise.resolve(new Response()); } });
    assert.deepEqual(anotado, []);
    assert.deepEqual(pedidos, []);
  });
});

describe("RF-TAL-01: empezar a entrar tiene su propio freno por conexión (R32)", () => {
  const TOPE = FRENOS_DE_TALENTO.entrar.pedidos;
  const entrar = (ip: string, camino = "/api/auth/sign-in/social"): Request =>
    new Request(`${WEB}${camino}`, { method: "POST", headers: { "cf-connecting-ip": ip, "content-type": "application/json" }, body: "{}" });
  const hastaElTope = async (m: Montaje, ip: string): Promise<void> => {
    for (let i = 0; i < TOPE; i++) assert.equal((await m.pedir(entrar(ip))).status, 200, `intento ${String(i + 1)}`);
  };

  it("RF-TAL-01: el intento 31 recibe 429 con «demasiados intentos» y cuánto esperar, la función no se llama, y el registro no lleva la IP", async () => {
    const m = montar({ entran: TOPE });
    await hastaElTope(m, IP);
    const r = await m.pedir(entrar(IP));
    assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
    assert.deepEqual(await problemaDe(r), { estado: 429, clave: ERRORES_DE_TALENTO.demasiados, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(m.funcion.length, TOPE);
    assert.deepEqual(m.anotado, ["El freno FRENO_DE_ENTRAR cortó un pedido."]);
  });

  it("RF-TAL-01: desde otra conexión se entra, y dos direcciones IPv6 de la misma /64 comparten el tope", async () => {
    const m = montar({ entran: TOPE });
    await hastaElTope(m, "2001:db8:1:2::1");
    assert.equal((await m.pedir(entrar("2001:db8:1:2:ffff:ffff:ffff:ffff"))).status, 429);
    assert.equal((await m.pedir(entrar("198.51.100.4"))).status, 200);
  });

  it("RF-TAL-01: la vuelta de Google y el resto de /api no gastan el freno de entrar", async () => {
    const m = montar({ entran: 0 });
    for (const camino of ["/api/auth/callback/google?code=x&state=y", "/api/auth/get-session", "/api/auth/sign-out", "/api/auth/sign-inx", "/api/avisos"]) {
      assert.equal((await m.pedir(new Request(`${WEB}${camino}`, { headers: { "cf-connecting-ip": IP } }))).status, 200, camino);
    }
    assert.deepEqual(m.clavesDeEntrar, []);
    for (const camino of ["/api/auth/sign-in", "/api/auth/sign-in/social", "/api/auth/sign-in/email"]) {
      assert.equal((await m.pedir(entrar(IP, camino))).status, 429, camino);
    }
  });

  // Revisión de R32: 30 imágenes en otra web, apuntando a /api/auth/sign-in/x,
  // gastaban el cupo de entrar de quien la visitaba.
  const desde = (encabezados: Record<string, string>, metodo = "POST"): Request =>
    new Request(`${WEB}/api/auth/sign-in/social`, { method: metodo, headers: { "cf-connecting-ip": IP, ...encabezados }, ...(metodo === "POST" ? { body: "{}" } : {}) });

  it("RF-TAL-01: lo que manda otra web, o no es un POST, no gasta ningún freno ni llega a la función", async () => {
    const AJENOS: ReadonlyArray<readonly [string, number, Request]> = [
      ["una imagen de otra web", 405, desde({ "sec-fetch-site": "cross-site", accept: "image/*" }, "GET")],
      ["un GET de la propia web", 405, desde({ "sec-fetch-site": "same-origin" }, "GET")],
      ["un HEAD", 405, desde({}, "HEAD")],
      ["un OPTIONS", 405, desde({}, "OPTIONS")],
      ["un formulario de otra web", 403, desde({ "sec-fetch-site": "cross-site", origin: "https://otra.example" })],
      ["otra dirección de la misma zona", 403, desde({ "sec-fetch-site": "same-site" })],
      ["sin página que lo pida", 403, desde({ "sec-fetch-site": "none" })],
      ["solo el Origin de otra web", 403, desde({ origin: "https://otra.example" })],
      ["un Origin nulo", 403, desde({ origin: "null" })],
      ["la web sin cifrar como Origin", 403, desde({ origin: `http://${DIRECCION}` })],
      ["Origin propio pero Sec-Fetch-Site ajeno", 403, desde({ origin: WEB, "sec-fetch-site": "cross-site" })],
    ];
    const m = montar();
    for (const [caso, estado, pedido] of AJENOS) {
      const r = await m.pedir(pedido);
      assert.equal(r.status, estado, caso);
      assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO, caso);
    }
    assert.deepEqual(m.claves, []);
    assert.deepEqual(m.clavesDeEntrar, []);
    assert.equal(m.funcion.length, 0);
    assert.deepEqual(m.anotado, [], "no deja una línea por cada pedido ajeno");
    assert.deepEqual(await problemaDe(await m.pedir(desde({ origin: "https://otra.example" }))), { estado: 403, clave: ERRORES_DE_TALENTO.otroOrigen, tipo: TIPO_DEL_PROBLEMA });
  });

  it("RF-TAL-01: el pedido de la web se cuenta y llega: con sus dos encabezados, con uno o sin ninguno", async () => {
    const m = montar();
    for (const encabezados of [{ origin: WEB, "sec-fetch-site": "same-origin" }, { origin: WEB }, { "sec-fetch-site": "same-origin" }, {}] as Record<string, string>[]) {
      assert.equal((await m.pedir(desde(encabezados))).status, 200, JSON.stringify(encabezados));
    }
    assert.equal(m.clavesDeEntrar.length, 4);
    assert.equal(m.funcion.length, 4);
  });

  it("RF-TAL-01: la vuelta de Google, que es un GET que llega desde Google, sigue pasando", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`${WEB}/api/auth/callback/google?code=x&state=y`, { headers: { "cf-connecting-ip": IP, "sec-fetch-site": "cross-site", accept: NAVEGACION } }));
    assert.equal(r.status, 200);
    assert.equal(m.funcion.length, 1);
  });

  it("RF-TAL-01: lo que otra web hace pedir a cualquier otro /api no gasta el freno general ni llega a la función", async () => {
    const ajeno = (encabezados: Record<string, string>, metodo = "GET"): Request =>
      new Request(`${WEB}/api/salud`, { method: metodo, headers: { "cf-connecting-ip": IP, ...encabezados }, ...(metodo === "POST" ? { body: "{}" } : {}) });
    const m = montar();
    for (const [caso, pedido] of [
      ["una imagen", ajeno({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "no-cors", "sec-fetch-dest": "image" })],
      ["un fetch", ajeno({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "no-cors", "sec-fetch-dest": "empty" })],
      ["un marco", ajeno({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "iframe" })],
      ["un formulario", ajeno({ "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document", origin: "https://otra.example" }, "POST")],
      ["otra dirección de la misma zona", ajeno({ "sec-fetch-site": "same-site", "sec-fetch-dest": "image" })],
      ["solo el Origin de otra web", ajeno({ origin: "https://otra.example" }, "POST")],
    ] as const) {
      assert.deepEqual(await problemaDe(await m.pedir(pedido)), { estado: 403, clave: ERRORES_DE_TALENTO.otroOrigen, tipo: TIPO_DEL_PROBLEMA }, caso);
    }
    assert.deepEqual(m.claves, []);
    assert.equal(m.funcion.length, 0);
  });

  it("RF-TAL-01: un enlace desde otra web, que carga la página entera, sigue pasando", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`${WEB}/api/salud`, { headers: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document", accept: NAVEGACION } }));
    assert.equal(r.status, 200);
    assert.equal(m.claves.length, 1);
  });

  it("RF-TAL-01: corre después del freno general: lo que ese ya cortó no gasta el de entrar", async () => {
    const m = montar({ pasan: 0 });
    assert.equal((await m.pedir(entrar(IP))).status, 429);
    assert.deepEqual(m.clavesDeEntrar, []);
  });

  it("RF-TAL-01: si el freno de entrar falla, 503 con la clave de «sin servidor»; la función no se llama", async () => {
    const m = montar({ cambios: { [VARIABLES.frenoDeEntrar]: { limit: () => Promise.reject(new Error("freno caído con datos de alguien")) } } });
    const r = await m.pedir(entrar(IP));
    assert.deepEqual(await problemaDe(r), { estado: 503, clave: ERRORES_DE_TALENTO.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(m.funcion.length, 0);
    assert.ok(!m.anotado.join("\n").includes("datos de alguien"));
  });
});
