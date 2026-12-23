// El repartidor (donde-corre-el-sistema.md, decisiones 1 y 7): las páginas salen
// de los archivos fijos con sus encabezados de seguridad, lo que se reenvía llega
// a la función con la región, el secreto y la IP de la persona, el freno por IP
// corta antes de reenviar, y sin su configuración completa no reenvía nada.
// Atiende el panel solo en su dirección (CODDVISOR_PANEL_DIRECCION).
//
// Desde el 11-dic-2026, /api del panel ya no llega a la función: se retiró con
// la entrada vieja (arquitectura/propuestas/retirar-la-entrada-vieja.md). Lo
// que se reenvía es lo de la comunidad, así que las pruebas del reenvío y del
// freno piden por su dirección; las demás de la comunidad están en
// comunidad.test.ts.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it, mock } from "node:test";
import Worker, {
  API_RETIRADA, claveDelFreno, PAGINAS_RETIRADAS, ENCABEZADOS, ERRORES, FRENOS, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD, pedirLaCopia, PORTADA_DEL_PANEL, PREFIJO_DE_LA_COMUNIDAD, repartir,
  SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, VARIABLES,
  type EntornoDelRepartidor, type Freno,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const PANEL = "app.coddvisor.test";
const APP = `https://${PANEL}`;
/** La comunidad: lo único que el Worker reenvía a la función desde que se retiró /api del panel. */
const COMUNIDAD = "comunidad.coddvisor.test";
const CO = `https://${COMUNIDAD}`;
const CON_LA_COMUNIDAD = { [VARIABLES.comunidad]: COMUNIDAD };
/** Una navegación del navegador: pide una página. */
const NAVEGACION = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
/** Los únicos periodos que acepta el enlace de límite de velocidad de Workers, en segundos. */
const PERIODOS_DE_CLOUDFLARE: readonly number[] = [10, 60];

interface FrenoDePrueba extends Freno {
  readonly claves: string[];
}

function freno(pasan = Number.POSITIVE_INFINITY): FrenoDePrueba {
  const claves: string[] = [];
  return {
    claves,
    limit({ key }) {
      claves.push(key);
      return Promise.resolve({ success: claves.length <= pasan });
    },
  };
}

interface Montaje {
  readonly env: Record<string, unknown>;
  readonly pedidos: Request[];
  readonly paginas: Request[];
  readonly anotado: string[];
  readonly frenoDeLaApi: FrenoDePrueba;
  readonly pedir: (pedido: Request) => Promise<Response>;
  readonly opciones: { anotar: (m: string) => void; pedirALaFuncion: (p: Request) => Promise<Response> };
}

function montar({
  respuesta = (): Response => Response.json({ ok: true }), cambios = {} as Record<string, unknown>, frenoDeLaApi = freno(), metodosDeLaComunidad = undefined as readonly string[] | undefined,
} = {}): Montaje {
  const pedidos: Request[] = [];
  const paginas: Request[] = [];
  const anotado: string[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch(p: Request): Promise<Response> {
        paginas.push(p);
        return Promise.resolve(new Response("<!doctype html>", { headers: { "content-type": "text/html" } }));
      },
    },
    [VARIABLES.frenoDeLaApi]: frenoDeLaApi,
    [VARIABLES.frenoDeBuscar]: freno(),
    [VARIABLES.funcion]: FUNCION,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    [VARIABLES.panel]: PANEL,
    ...CON_LA_COMUNIDAD,
    ...cambios,
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => {
      pedidos.push(p);
      return Promise.resolve(respuesta());
    },
    ...(metodosDeLaComunidad === undefined ? {} : { metodosDeLaComunidad }),
  };
  return { env, pedidos, paginas, anotado, frenoDeLaApi, opciones, pedir: (p) => repartir(p, env as EntornoDelRepartidor, opciones) };
}

describe("lo que el repartidor reenvía a la función (desde el 11-dic-2026, solo lo de la comunidad)", () => {
  const enLaFuncion = (camino: string): string => `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}${camino}`;
  // Lo que lleva cuerpo, la comunidad todavía no lo atiende: el Worker le responde
  // 405 sin leerlo (comunidad-metodos.test.ts). Estas pruebas reenvían el cuerpo
  // como cuando el servicio tenga rutas que escriben: con esos métodos en la lista.
  const PARA_ESCRIBIR = { metodosDeLaComunidad: [...METODOS_DE_LA_COMUNIDAD, "POST", "PUT"] };

  it("con la región, el secreto y la IP de la persona, y el resto del pedido tal cual", async () => {
    const m = montar(PARA_ESCRIBIR);
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, {
      method: "POST",
      headers: { "cf-connecting-ip": "203.0.113.7", "content-type": "application/json", origin: CO, cookie: "__Host-coddvisor-comunidad=abc" },
      body: JSON.stringify({ texto: "Me sirvió" }),
    }));
    assert.equal(r.status, 200);
    assert.equal(m.pedidos.length, 1);
    const p = m.pedidos[0];
    assert.ok(p);
    assert.equal(p.url, enLaFuncion("/hilo/abc"));
    assert.equal(p.method, "POST");
    assert.equal(p.redirect, "manual");
    assert.equal(p.headers.get(ENCABEZADOS.region), "sa-east-1");
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.ip), "203.0.113.7");
    assert.equal(p.headers.get("origin"), CO);
    assert.equal(p.headers.get("cookie"), "__Host-coddvisor-comunidad=abc");
    assert.deepEqual(await p.json(), { texto: "Me sirvió" });
  });

  it("todo pedido que se reenvía lleva la región, sea cual sea su camino o su método", async () => {
    const m = montar(PARA_ESCRIBIR);
    for (const [metodo, camino] of [["GET", "/espacios"], ["POST", "/hilo/abc"], ["GET", "/buscar?q=caja"], ["HEAD", "/espacios"], ["PUT", "/lo-que-venga"]] as const) {
      await m.pedir(new Request(`${CO}${camino}`, { method: metodo, ...(metodo === "POST" || metodo === "PUT" ? { body: "{}" } : {}) }));
    }
    assert.equal(m.pedidos.length, 5);
    for (const p of m.pedidos) assert.equal(p.headers.get(ENCABEZADOS.region), "sa-east-1", p.url);
  });

  it("lo que la persona manda en los encabezados del contrato se descarta y lo pone el repartidor", async () => {
    const m = montar();
    await m.pedir(new Request(`${CO}/espacios`, {
      headers: { [ENCABEZADOS.secreto]: "inventado", [ENCABEZADOS.ip]: "198.51.100.1", [ENCABEZADOS.region]: "us-east-1", "cf-connecting-ip": "203.0.113.9" },
    }));
    const p = m.pedidos[0];
    assert.ok(p);
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.ip), "203.0.113.9");
    assert.equal(p.headers.get(ENCABEZADOS.region), "sa-east-1");
  });

  it("la respuesta vuelve con su estado, su redirección y todas sus cookies", async () => {
    const m = montar({
      ...PARA_ESCRIBIR,
      respuesta: () => {
        const h = new Headers({ location: "/hilo/abc" });
        h.append("set-cookie", "__Host-coddvisor-uno=1; Path=/; Secure; HttpOnly");
        h.append("set-cookie", "__Host-coddvisor-dos=2; Path=/; Secure; HttpOnly");
        return new Response(null, { status: 303, headers: h });
      },
    });
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST", body: "{}" }));
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), "/hilo/abc");
    assert.deepEqual(r.headers.getSetCookie(), ["__Host-coddvisor-uno=1; Path=/; Secure; HttpOnly", "__Host-coddvisor-dos=2; Path=/; Secure; HttpOnly"]);
  });

  it("un cuerpo más largo que el tope no se reenvía", async () => {
    const m = montar(PARA_ESCRIBIR);
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST", body: new Uint8Array(LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido + 1) }));
    assert.equal(r.status, 413);
    assert.equal(m.pedidos.length, 0);
  });

  for (const [nombre, encabezados] of [["con un largo declarado falso", { "content-length": "10" }], ["sin largo declarado (por partes)", {}]] as const) {
    it(`un cuerpo por partes ${nombre} se corta apenas pasa el tope, sin leerlo entero`, async () => {
      const trozo = 64 * 1024;
      const total = 20 * LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido;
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
      const m = montar(PARA_ESCRIBIR);
      const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST", body: cuerpo, headers: encabezados, duplex: "half" } as RequestInit));
      assert.equal(r.status, 413);
      assert.equal(m.pedidos.length, 0);
      assert.ok(entregados * trozo <= LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido + 4 * trozo, `leyó ${String(entregados)} trozos`);
    });
  }

  // Revisión de la solicitud 634 (22-dic-2026): en Talento ya no tumbaba al
  // Worker; en la comunidad, el error de leer el cuerpo salía sin atrapar.
  it("un cuerpo que se corta a mitad de la lectura no tumba al Worker: 400 «pedido_invalido», sin llegar a la función, y el registro solo lleva el nombre del error", async () => {
    let entregados = 0;
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        entregados += 1;
        if (entregados > 2) control.error(new TypeError("la conexión se cortó con 203.0.113.7"));
        else control.enqueue(new Uint8Array(1024));
      },
    }, { highWaterMark: 0 });
    const m = montar(PARA_ESCRIBIR);
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST", body: cuerpo, headers: { "cf-connecting-ip": "203.0.113.7" }, duplex: "half" } as RequestInit));
    assert.equal(r.status, 400);
    assert.deepEqual(await r.json(), { error: ERRORES.largo });
    assert.equal(r.headers.get("cache-control"), "no-store");
    for (const [nombre, valor] of Object.entries(SOLO_CON_CIFRADO)) assert.equal(r.headers.get(nombre), valor, nombre);
    assert.equal(m.pedidos.length, 0);
    assert.equal(m.anotado.length, 1);
    assert.match(m.anotado[0] ?? "", /TypeError/);
    assert.doesNotMatch(m.anotado[0] ?? "", /203\.0\.113\.7|se cortó/);
  });

  // Revisión de seguridad de la solicitud 651: el try envolvía todo el armado del
  // pedido. Hasta el 22-dic-2026 el armado se hacía fallar con un secreto con un
  // salto de línea, que ahora se rechaza al leer el entorno, antes de armar nada
  // («un secreto con algo que no es una letra visible de ASCII…», abajo). Por eso
  // falla a propósito: poner el encabezado del secreto lanza un TypeError.
  it("solo el error de leer el cuerpo responde como un cuerpo cortado: un error al armar el pedido no se anota así", async () => {
    const poner = Headers.prototype.set;
    const espia = mock.method(Headers.prototype, "set", function (this: Headers, nombre: string, valor: string): void {
      if (nombre === ENCABEZADOS.secreto) throw new TypeError("el armado falló");
      poner.call(this, nombre, valor);
    });
    try {
      const m = montar(PARA_ESCRIBIR);
      for (const init of [{ method: "POST", body: "{}" }, { method: "GET" }]) {
        const r = await m.pedir(new Request(`${CO}/hilo/abc`, init)).catch((error: unknown) => error);
        assert.equal(r instanceof Response && r.status === 400, false, `${init.method}: no responde como un cuerpo cortado`);
      }
      const armados = espia.mock.calls.filter((llamada) => llamada.arguments[0] === ENCABEZADOS.secreto).length;
      assert.equal(armados, 2, "los dos pedidos llegaron al armado, el POST después de leer su cuerpo");
      assert.equal(m.pedidos.length, 0);
      assert.deepEqual(m.anotado.filter((linea) => linea.includes("cuerpo")), []);
    } finally {
      espia.mock.restore();
    }
  });

  it("un cuerpo por partes dentro del tope llega entero", async () => {
    const m = montar(PARA_ESCRIBIR);
    const partes = ["{\"a\":", "1}"];
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        const p = partes.shift();
        if (p === undefined) control.close();
        else control.enqueue(new TextEncoder().encode(p));
      },
    });
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST", body: cuerpo, duplex: "half" } as RequestInit));
    assert.equal(r.status, 200);
    assert.deepEqual(await m.pedidos[0]?.json(), { a: 1 });
  });

  it("un POST sin cuerpo se reenvía con el cuerpo vacío", async () => {
    const m = montar(PARA_ESCRIBIR);
    const r = await m.pedir(new Request(`${CO}/hilo/abc`, { method: "POST" }));
    assert.equal(r.status, 200);
    assert.equal(await m.pedidos[0]?.text(), "");
  });
});

describe("/api del panel, retirada con la entrada vieja", () => {
  const CAMINOS = ["/api/entrar/correo", "/api/abrir/permiso", "/api/abrir/cuenta", "/api/abrir", "/api/negocios", "/api/salir", "/api/lo-que-venga"];

  it("responde 410 «no_disponible» en JSON a todo camino y método, sin la función ni el freno", async () => {
    const m = montar();
    for (const camino of CAMINOS) {
      for (const metodo of ["GET", "POST", "PUT", "DELETE"]) {
        const r = await m.pedir(new Request(`${APP}${camino}`, { method: metodo, headers: { "cf-connecting-ip": "203.0.113.7", accept: "application/json" }, ...(metodo === "GET" ? {} : { body: "{}" }) }));
        assert.equal(r.status, API_RETIRADA.estado, `${metodo} ${camino}`);
        assert.equal(r.status, 410);
        assert.deepEqual(await r.json(), { error: ERRORES.noDisponible });
        assert.equal(r.headers.get("cache-control"), "no-store");
        for (const [nombre, valor] of Object.entries(SOLO_CON_CIFRADO)) assert.equal(r.headers.get(nombre), valor);
      }
    }
    assert.equal(ERRORES.noDisponible, "no_disponible");
    assert.equal(m.pedidos.length + m.paginas.length, 0);
    assert.deepEqual(m.frenoDeLaApi.claves, []);
    assert.deepEqual(m.anotado, []);
  });

  it("una navegación, como la vuelta de Google, va a la página de espera: una persona no ve un JSON", async () => {
    const m = montar();
    for (const camino of ["/api/entrar/google/vuelta?code=x&state=y", "/api/abrir/cuenta/vuelta?code=x", "/api/negocios"]) {
      for (const metodo of ["GET", "HEAD"]) {
        const r = await m.pedir(new Request(`${APP}${camino}`, { method: metodo, headers: { accept: NAVEGACION } }));
        assert.equal(r.status, 303, `${metodo} ${camino}`);
        assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL);
        assert.equal(r.headers.get("cache-control"), "no-store");
      }
    }
    // Lo que pide un programa (fetch, sin pedir una página) y lo que cambia algo reciben el 410.
    const programa = await m.pedir(new Request(`${APP}/api/negocios`, { headers: { accept: "*/*" } }));
    const formulario = await m.pedir(new Request(`${APP}/api/entrar/correo`, { method: "POST", headers: { accept: NAVEGACION }, body: "{}" }));
    assert.equal(programa.status, 410);
    assert.equal(formulario.status, 410);
    assert.equal(m.pedidos.length, 0);
  });

  it("no lee el cuerpo de lo que llega", async () => {
    let leidos = 0;
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        leidos += 1;
        control.enqueue(new Uint8Array(1024));
      },
    }, { highWaterMark: 0 });
    const m = montar();
    const r = await m.pedir(new Request(`${APP}/api/abrir/permiso`, { method: "POST", body: cuerpo, duplex: "half" } as RequestInit));
    assert.equal(r.status, 410);
    assert.equal(leidos, 0);
  });

  it("sin cifrar tampoco llega: el mismo 410, sin la función ni el freno", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`http://${PANEL}/api/entrar/correo`, { method: "POST", body: "{\"contrasena\":\"x\"}", headers: { "cf-connecting-ip": "203.0.113.7" } }));
    assert.equal(r.status, 410);
    assert.deepEqual(await r.json(), { error: ERRORES.noDisponible });
    assert.equal(m.pedidos.length, 0);
    assert.deepEqual(m.frenoDeLaApi.claves, []);
  });

  it("la comunidad, en el mismo Worker, sigue llegando a la función", async () => {
    const m = montar();
    const panel = await m.pedir(new Request(`${APP}/api/negocios`));
    const comunidad = await m.pedir(new Request(`${CO}/espacios`));
    assert.equal(panel.status, 410);
    assert.equal(comunidad.status, 200);
    assert.deepEqual(m.pedidos.map((p) => p.url), [`${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/espacios`]);
  });
});

describe("solo con cifrado", () => {
  it("las páginas y las respuestas de /api piden al navegador quedarse en https, sin tocar otros subdominios", async () => {
    const m = montar();
    const pagina = await m.pedir(new Request(`${APP}/pronto/`));
    const api = await m.pedir(new Request(`${APP}/api/negocios`));
    for (const r of [pagina, api]) {
      for (const [nombre, valor] of Object.entries(SOLO_CON_CIFRADO)) assert.equal(r.headers.get(nombre), valor);
    }
    assert.ok(!Object.values(SOLO_CON_CIFRADO).some((v) => v.toLowerCase().includes("includesubdomains")));
  });
});

describe("las páginas", () => {
  it("si una página llega al Worker, sale de los archivos fijos con los encabezados de seguridad", async () => {
    const m = montar();
    const r = await m.pedir(new Request(`${APP}/pronto/`));
    assert.equal(m.paginas.length, 1);
    assert.equal(m.pedidos.length, 0);
    for (const [nombre, valor] of Object.entries(SEGURIDAD_DE_LAS_PAGINAS)) assert.equal(r.headers.get(nombre), valor);
  });

  it("/apis o /api sin barra no son de la función", async () => {
    const m = montar();
    await m.pedir(new Request(`${APP}/apis/algo`));
    await m.pedir(new Request(`${APP}/api`));
    assert.equal(m.pedidos.length, 0);
    assert.equal(m.paginas.length, 2);
  });

  it("la raíz lleva a la página de espera, también sin cifrar (Always Use HTTPS la lleva antes a https)", async () => {
    const m = montar();
    for (const base of [APP, `http://${PANEL}`]) {
      const r = await m.pedir(new Request(`${base}/`));
      assert.equal(r.status, 303);
      assert.equal(r.headers.get("location"), "/pronto/");
      assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL);
    }
    assert.equal(m.pedidos.length + m.paginas.length, 0);
  });

  it("un enlace guardado a una página retirada (entrar, el inicio, o lo que cuelga de ellas) lleva a la espera, no a una página en blanco", async () => {
    const m = montar();
    assert.deepEqual([...PAGINAS_RETIRADAS], ["/entrar", "/inicio"]);
    for (const camino of ["/entrar", "/entrar/", "/entrar/segundo-paso?desde=x", "/entrar/abrir-con-google", "/inicio/", "/inicio"]) {
      const r = await m.pedir(new Request(`${APP}${camino}`));
      assert.equal(r.status, 303, camino);
      assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL, camino);
    }
    assert.equal(m.paginas.length + m.pedidos.length, 0);
    // Un nombre que solo empieza igual sale de los archivos fijos, como cualquier otro.
    await m.pedir(new Request(`${APP}/entrarlo`));
    assert.equal(m.paginas.length, 1);
  });

  it("la portada es una página de la oficina que existe, y las pantallas de entrar ya no están", () => {
    const oficina = new URL("../../oficina/", import.meta.url);
    assert.ok(existsSync(new URL(`.${PORTADA_DEL_PANEL}index.html`, oficina)), PORTADA_DEL_PANEL);
    for (const retirada of ["entrar/", "inicio/"]) assert.equal(existsSync(new URL(retirada, oficina)), false, retirada);
  });
});

describe("solo en la dirección del panel", () => {
  it("una dirección que no es la del panel responde que no existe, sin la función, los archivos ni el freno", async () => {
    const m = montar();
    for (const base of ["https://otro.coddvisor.test", `https://${PANEL}.`, "https://abcdefghijklmnopqrst.supabase.co", `http://www.${PANEL}`]) {
      for (const camino of ["/", "/api/negocios", "/pronto/", "/privacidad/", "/entrar/"]) {
        const r = await m.pedir(new Request(`${base}${camino}`, { headers: { "cf-connecting-ip": "203.0.113.7" } }));
        assert.equal(r.status, 404, `${base}${camino}`);
        assert.deepEqual(await r.json(), { error: ERRORES.noExiste });
        assert.equal(r.headers.get("cache-control"), "no-store");
      }
    }
    assert.equal(m.pedidos.length + m.paginas.length + m.frenoDeLaApi.claves.length, 0);
  });

  it("en su dirección, el panel sirve sus páginas, lleva la raíz a la espera y responde /api retirada, sin la función ni el freno", async () => {
    const m = montar();
    const pagina = await m.pedir(new Request(`${APP}/pronto/`));
    const api = await m.pedir(new Request(`${APP}/api/negocios`, { headers: { "cf-connecting-ip": "203.0.113.7" } }));
    const raiz = await m.pedir(new Request(`${APP}/`));
    assert.equal(pagina.status, 200);
    assert.equal(api.status, 410);
    assert.equal(raiz.status, 303);
    assert.equal(m.pedidos.length, 0);
    assert.deepEqual(m.frenoDeLaApi.claves, []);
    assert.deepEqual(m.anotado, []);
  });
});

describe("el freno por IP", () => {
  // Desde el 11-dic-2026 el freno cuenta solo lo de la comunidad: /api del panel
  // responde retirada sin pasar por él. Que el freno ancho corte con el aviso
  // «demasiados» y que su falla muestre el aviso «interno» lo prueba comunidad.test.ts.

  it("si un freno falla, no llega a la función y anota una sola línea, con solo el nombre del error y sin la IP", async () => {
    const roto: Freno = { limit: () => Promise.reject(new RangeError("sin enlace 203.0.113.7")) };
    for (const cambios of [{ [VARIABLES.frenoDeLaApi]: roto }, { [VARIABLES.frenoDeBuscar]: roto }]) {
      const m = montar({ cambios });
      const r = await m.pedir(new Request(`${CO}/buscar?q=caja`, { headers: { "cf-connecting-ip": "203.0.113.7" } }));
      assert.equal(r.status, 503);
      assert.equal(m.pedidos.length, 0);
      assert.equal(m.anotado.length, 1);
      assert.match(m.anotado[0] ?? "", /RangeError$/);
      assert.ok(!(m.anotado[0] ?? "").includes("203.0.113.7"), "lo anotado no lleva la IP");
    }
  });

  it("con IPv6 cuenta por la red /64: dos direcciones de la misma red comparten cupo, y la función recibe la IP entera", async () => {
    const m = montar({ frenoDeLaApi: freno(1) });
    const primera = await m.pedir(new Request(`${CO}/espacios`, { headers: { "cf-connecting-ip": "2001:db8:1:2::1" } }));
    const segunda = await m.pedir(new Request(`${CO}/espacios`, { headers: { "cf-connecting-ip": "2001:db8:1:2:ffff:abcd:1234:5678" } }));
    assert.equal(primera.status, 200);
    assert.equal(segunda.status, 429);
    assert.deepEqual(m.frenoDeLaApi.claves, ["2001:0db8:0001:0002::/64", "2001:0db8:0001:0002::/64"]);
    assert.equal(m.pedidos[0]?.headers.get(ENCABEZADOS.ip), "2001:db8:1:2::1");
  });

  it("la clave del freno: IPv4 entera, IPv6 por su /64, y la IPv4 escrita como IPv6 cuenta como IPv4", () => {
    const casos: ReadonlyArray<readonly [string, string]> = [
      ["203.0.113.7", "203.0.113.7"],
      ["2001:db8::1", "2001:0db8:0000:0000::/64"],
      ["2001:DB8:0:0:1:2:3:4", "2001:0db8:0000:0000::/64"],
      ["2001:db8:a:b:c:d:e:f", "2001:0db8:000a:000b::/64"],
      ["::1", "0000:0000:0000:0000::/64"],
      ["::", "0000:0000:0000:0000::/64"],
      ["fe80::1%eth0", "fe80:0000:0000:0000::/64"],
      ["::ffff:192.0.2.1", "192.0.2.1"],
      ["::ffff:c000:201", "192.0.2.1"],
      ["64:ff9b::192.0.2.1", "0064:ff9b:0000:0000::/64"],
      ["sin-ip", "sin-ip"],
      ["1:2:3", "1:2:3"],
      ["1::2::3", "1::2::3"],
      ["1:2:3:4:5:6:7:8:9", "1:2:3:4:5:6:7:8:9"],
      ["::ffff:300.0.0.1", "::ffff:300.0.0.1"],
    ];
    for (const [ip, clave] of casos) assert.equal(claveDelFreno(ip), clave, ip);
    assert.notEqual(claveDelFreno("2001:db8:0:1::1"), claveDelFreno("2001:db8:0:2::1"));
  });

  it("sin IP de Cloudflare todos comparten una clave, y la función recibe esa misma", async () => {
    const m = montar();
    await m.pedir(new Request(`${CO}/espacios`));
    assert.deepEqual(m.frenoDeLaApi.claves, ["sin-ip"]);
    assert.equal(m.pedidos[0]?.headers.get(ENCABEZADOS.ip), "sin-ip");
  });

  it("los frenos se declaran con un periodo que Cloudflare acepta y espacios distintos", () => {
    const frenos = Object.values(FRENOS);
    for (const f of frenos) {
      assert.ok(PERIODOS_DE_CLOUDFLARE.includes(f.periodoS), f.binding);
      assert.match(f.espacio, /^[1-9][0-9]*$/);
      assert.ok(f.pedidos > 0);
    }
    assert.equal(new Set(frenos.map((f) => f.espacio)).size, frenos.length);
    assert.equal(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS, Math.max(...frenos.map((f) => f.periodoS)));
  });
});

describe("sin su configuración completa, no reenvía nada", () => {
  const casos: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["sin secreto", { [VARIABLES.secreto]: undefined }],
    ["con un secreto corto", { [VARIABLES.secreto]: "corto" }],
    ["sin la dirección de la función", { [VARIABLES.funcion]: undefined }],
    ["con una dirección sin cifrar", { [VARIABLES.funcion]: "http://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio" }],
    ["con una dirección con consulta", { [VARIABLES.funcion]: `${FUNCION}?x=1` }],
    ["sin región", { [VARIABLES.region]: undefined }],
    ["con una región mal escrita", { [VARIABLES.region]: "sao paulo" }],
    ["sin el freno de /api", { [VARIABLES.frenoDeLaApi]: undefined }],
    ["sin el freno de buscar en la comunidad", { [VARIABLES.frenoDeBuscar]: undefined }],
    ["sin los archivos fijos", { [VARIABLES.paginas]: undefined }],
    ["sin la dirección del panel", { [VARIABLES.panel]: undefined }],
    ["con la dirección del panel escrita como origen", { [VARIABLES.panel]: APP }],
    ["con la dirección del panel en mayúsculas", { [VARIABLES.panel]: "App.Coddvisor.Test" }],
  ];
  for (const [nombre, cambios] of casos) {
    it(nombre, async () => {
      const m = montar({ cambios });
      const r = await m.pedir(new Request(`${APP}/api/negocios`));
      assert.equal(r.status, 503);
      assert.deepEqual(await r.json(), { error: ERRORES.interno });
      assert.equal(m.pedidos.length, 0);
      assert.equal(m.anotado.length, 1);
      assert.ok(!(m.anotado[0] ?? "").includes(SECRETO), "lo anotado no lleva el secreto");
    });
  }
});

// Revisión de seguridad de la solicitud 651 (22-dic-2026): la lectura del entorno
// miraba solo el largo del secreto. Con un salto de línea, un retorno de carro o
// un carácter nulo adentro, armar los encabezados para la función lanzaba un
// TypeError, y el Worker caía en cada pedido de la comunidad y en cada vuelta del
// reloj (en Node, también con una letra que no cabe en un byte). Con otra letra
// que no es visible de ASCII, el encabezado salía, pero ninguna función acepta un
// secreto así. Cualquiera de ellos cuenta como uno que falta.
describe("un secreto con algo que no es una letra visible de ASCII cuenta como uno que falta", () => {
  const MALOS: ReadonlyArray<readonly [string, string]> = [
    ["un salto de línea", `${SECRETO}\n${SECRETO}`],
    ["un retorno de carro", `${SECRETO}\r${SECRETO}`],
    ["un carácter nulo", `${SECRETO}\u0000${SECRETO}`],
    ["un carácter de control", `${SECRETO}\u0001${SECRETO}`],
    ["una letra que no es de ASCII", `${SECRETO}\u20ac`],
    ["un espacio", `${SECRETO} ${SECRETO}`],
  ];
  for (const [que, secreto] of MALOS) {
    it(`con ${que} adentro: 503 «interno» en la comunidad y en el panel, sin llegar a la función, y el registro nombra la variable sin su valor`, async () => {
      const m = montar({ cambios: { [VARIABLES.secreto]: secreto } });
      const pedidos = [new Request(`${CO}/hilo/abc`), new Request(`${CO}/hilo/abc`, { method: "POST", body: "{}" }), new Request(`${APP}/`)];
      for (const pedido of pedidos) {
        const r = await m.pedir(pedido);
        assert.equal(r.status, 503, `${pedido.method} ${pedido.url}`);
        assert.deepEqual(await r.json(), { error: ERRORES.interno });
      }
      assert.equal(m.pedidos.length, 0);
      assert.equal(m.anotado.length, pedidos.length);
      for (const linea of m.anotado) {
        assert.ok(linea.includes(VARIABLES.secreto), linea);
        assert.ok(!linea.includes(SECRETO), "lo anotado no lleva el secreto");
      }
    });
  }

  it("con un salto de línea adentro, el reloj no pide la copia de las guías ni cae: lo anota, sin el secreto", async () => {
    const m = montar({ cambios: { [VARIABLES.secreto]: `${SECRETO}\n${SECRETO}` } });
    await pedirLaCopia(m.env as EntornoDelRepartidor, m.opciones);
    assert.equal(m.pedidos.length, 0);
    assert.equal(m.anotado.length, 1);
    assert.ok((m.anotado[0] ?? "").includes(VARIABLES.secreto), m.anotado[0]);
    assert.ok(!(m.anotado[0] ?? "").includes(SECRETO), "lo anotado no lleva el secreto");
  });
});

describe("el archivo de entrada", () => {
  it("exporta el fetch que llama Cloudflare, con el entorno y el contexto del pedido", async () => {
    const m = montar();
    const tareas: Promise<unknown>[] = [];
    const r = await Worker.fetch(new Request(`${APP}/pronto/`), m.env as EntornoDelRepartidor, { waitUntil: (t: Promise<unknown>) => { tareas.push(t); } });
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    // Sin el contexto (o con otro que no sirve) también responde.
    for (const contexto of [undefined, null, {}, { waitUntil: "no" }]) {
      const otra = await Worker.fetch(new Request(`${APP}/pronto/`), m.env as EntornoDelRepartidor, contexto);
      assert.equal(otra.status, 200);
    }
    assert.deepEqual(tareas, []);
  });
});
