// Revisión adversaria de R9 solicitud 4: cada prueba intenta un estado que no
// debería existir en el Worker de Talento. Las que fallan son hallazgos.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIMITES_DEL_REPARTIDOR, repartir, VARIABLES, type EntornoDelRepartidor } from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/talento";
const SECRETO = "t".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const DIRECCION = "talento.coddvisor.test";
const WEB = `https://${DIRECCION}`;
const NAVEGACION = "text/html,application/xhtml+xml";

function montar(responde: () => Promise<Response> = () => Promise.resolve(Response.json({ ok: true })), cambios: Record<string, unknown> = {}) {
  const funcion: Request[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: { fetch: () => Promise.resolve(new Response("<html>", { headers: { "content-type": "text/html" } })) },
    [VARIABLES.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
    [VARIABLES.frenoDeEntrar]: { limit: () => Promise.resolve({ success: true }) },
    [VARIABLES.talento]: DIRECCION, [VARIABLES.funcionDeTalento]: FUNCION, [VARIABLES.regionDeTalento]: "xx-ejemplo-9", [VARIABLES.secretoDeTalento]: SECRETO,
    ...cambios,
  };
  const opciones = { anotar: () => {}, pedirALaFuncion: (p: Request) => { funcion.push(p); return responde(); } };
  return { env, funcion, pedir: (p: Request) => repartir(p, env as EntornoDelRepartidor, opciones) };
}

describe("adversaria R9-S4: un Worker no es del panel y de Talento a la vez", () => {
  it("con las variables de Talento y el freno de la búsqueda de la comunidad (un enlace, no un texto), el Worker no debe atender", async () => {
    const m = montar(undefined, { [VARIABLES.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) } });
    const r = await m.pedir(new Request(`${WEB}/api/avisos`));
    assert.equal(r.status, 503, "un Worker con el freno de la comunidad no es de Talento");
    assert.equal(m.funcion.length, 0);
  });
});

describe("adversaria R9-S4: toda respuesta de Talento lleva noindex hasta abrir", () => {
  it("la vuelta de Google que falla (navegación) redirige con noindex", async () => {
    const m = montar(() => Promise.reject(new TypeError("x")));
    const r = await m.pedir(new Request(`${WEB}/api/auth/callback/google?code=x`, { headers: { accept: NAVEGACION } }));
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
  });
  it("la redirección de http a https de /api lleva noindex", async () => {
    const r = await montar().pedir(new Request(`http://${DIRECCION}/api/avisos`));
    assert.equal(r.status, 308);
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
  });
  it("el 503 de un Worker de Talento mal configurado, en su propia dirección, lleva noindex", async () => {
    const r = await montar(undefined, { [VARIABLES.secretoDeTalento]: "corto" }).pedir(new Request(`${WEB}/`));
    assert.equal(r.status, 503);
    assert.equal(r.headers.get("x-robots-tag"), "noindex");
  });
});

describe("adversaria R9-S4: nada de la zona ni el secreto salen a la persona", () => {
  const COOKIES = [
    "a=b; Domain=coddvisor.test", "a=b; domain=.coddvisor.test; Path=/", "a=b;Domain=TALENTO.coddvisor.test", "a=b; \tDomain\t=\tcoddvisor.test",
    "a=b; Domain=coddvisor.test; Domain=", "a=b; Path=/; DOMAIN = coddvisor.test ; Secure", "a=b; Domain=supabase.co", "a=b; Domain=coddvisor.test.",
  ];
  for (const cookie of COOKIES) {
    it(`la cookie «${cookie.replace(/\t/g, "\\t")}» no sale`, async () => {
      const respuesta = new Response("{}");
      respuesta.headers.append("set-cookie", cookie);
      const r = await montar(() => Promise.resolve(respuesta)).pedir(new Request(`${WEB}/api/avisos`));
      assert.deepEqual(r.headers.getSetCookie(), []);
    });
  }
  it("si la función devuelve el secreto en un encabezado, no sale a la persona", async () => {
    const respuesta = new Response("{}", { headers: { "x-coddvisor-repartidor": SECRETO, "x-coddvisor-ip": "1.1.1.1" } });
    const r = await montar(() => Promise.resolve(respuesta)).pedir(new Request(`${WEB}/api/avisos`));
    assert.equal(r.headers.get("x-coddvisor-repartidor"), null);
  });
});

describe("adversaria R9-S4: otras direcciones nunca reciben /api", () => {
  for (const url of [`https://TALENTO.coddvisor.test:8443/api/avisos`, `https://${DIRECCION}./api/avisos`, `https://evil.test/api/avisos`, `https://${DIRECCION}.evil.test/api/avisos`]) {
    it(url, async () => {
      const m = montar();
      const r = await m.pedir(new Request(url));
      const esDeTalento = new URL(url).hostname === DIRECCION;
      if (!esDeTalento) assert.equal(m.funcion.length, 0);
      else assert.ok([200].includes(r.status));
    });
  }
  it("/api con barras codificadas no sale del camino de la función", async () => {
    for (const camino of ["/api/..%2fgestion/x", "/api/%2e%2e/gestion", "/api//..//x", "/api/%2e%2e%2f%2e%2e/gestion"]) {
      const m = montar();
      await m.pedir(new Request(`${WEB}${camino}`));
      for (const p of m.funcion) assert.ok(p.url.startsWith(`${FUNCION}/api/`), `${camino} -> ${p.url}`);
    }
  });
});
