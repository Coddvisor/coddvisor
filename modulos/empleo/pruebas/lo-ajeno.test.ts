// RF-TAL-18 y RF-TAL-25: lo que no es de quien pregunta, no existe para él.
// Un aviso de otro negocio, un negocio del que no es integrante o el panel del
// equipo responden 404 con la misma respuesta que lo que de verdad no existe:
// un 403 le diría a quien tantea que ahí hay algo. El 403 queda solo para
// quien no trae sesión. Las pruebas corren las rutas del módulo solas, sin la
// app del servidor (apoyo.ts).
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  type Negocio,
  OPCION,
  type Quien,
  type ServidorDeEmpleo,
  servidorDeEmpleo,
} from "./apoyo.ts";

let s: ServidorDeEmpleo;
let a: Negocio;
let b: Negocio;
let equipo: Quien;
/** Un borrador del negocio A. */
let aviso: string;

const cuerpoDeAviso = (local: string, extra: object = {}) => ({
  id: crypto.randomUUID(),
  opId: crypto.randomUUID(),
  establecimientoId: local,
  oficio: "cocina",
  puesto: "Ayudante de cocina",
  tareas: "Picar y ordenar.",
  pideExperiencia: false,
  opciones: [OPCION],
  ...extra,
});

interface Problema {
  clave: string;
  status: number;
}
const problema = async (r: Response) => (await r.json()) as Problema;

beforeAll(async () => {
  s = await servidorDeEmpleo();
  a = await s.negocioNuevo();
  b = await s.negocioNuevo();
  equipo = await s.equipo();
  const cuerpo = cuerpoDeAviso(a.local);
  const r = await s.pedir("/api/talento/avisos", a.dueno, { metodo: "POST", cuerpo });
  assert.strictEqual(r.status, 201);
  aviso = cuerpo.id;
});
afterAll(async () => {
  await s.pg.close();
});

describe("RF-TAL-18: el aviso de otro negocio no existe para quien pregunta", () => {
  const inexistente = () => crypto.randomUUID();
  const pedidos = [
    ["leerlo", (id: string) => ({ ruta: `/api/talento/avisos/${id}`, init: {} })],
    [
      "cambiarlo",
      (id: string) => ({
        ruta: `/api/talento/avisos/${id}`,
        init: { metodo: "PUT", cuerpo: { ...cuerpoDeAviso(a.local, { id }), version: 1 } },
      }),
    ],
    [
      "publicarlo",
      (id: string) => ({
        ruta: `/api/talento/avisos/${id}/publicar`,
        init: { metodo: "POST", cuerpo: { opId: crypto.randomUUID(), desde: "borrador" } },
      }),
    ],
    [
      "cerrarlo",
      (id: string) => ({
        ruta: `/api/talento/avisos/${id}/cerrar`,
        init: { metodo: "POST", cuerpo: { opId: crypto.randomUUID() } },
      }),
    ],
  ] as const;

  for (const [que, armar] of pedidos)
    it(`RF-TAL-18: al intentar ${que}, otro negocio recibe 404 y no 403, igual que con un aviso que no existe`, async () => {
      const ajeno = armar(aviso);
      const r = await s.pedir(ajeno.ruta, b.dueno, ajeno.init);
      assert.strictEqual(r.status, 404);
      const falso = armar(inexistente());
      const f = await s.pedir(falso.ruta, b.dueno, falso.init);
      assert.deepStrictEqual(await problema(r), await problema(f));
    });

  it("RF-TAL-18: lo que el otro negocio intentó no cambió nada, y el dueño lo sigue viendo igual", async () => {
    const r = await s.pedir(`/api/talento/avisos/${aviso}`, a.dueno);
    assert.strictEqual(r.status, 200);
    const visto = (await r.json()) as { puesto: string; situacion: string; version: number };
    assert.strictEqual(visto.puesto, "Ayudante de cocina");
    assert.strictEqual(visto.situacion, "borrador");
    assert.strictEqual(visto.version, 1);
  });

  it("RF-TAL-18: «mis avisos» trae solo los del negocio activo", async () => {
    const mios = (await (await s.pedir("/api/talento/avisos", a.dueno)).json()) as {
      avisos: { id: string }[];
    };
    assert.deepStrictEqual(
      mios.avisos.map((x) => x.id),
      [aviso],
    );
    const deB = (await (await s.pedir("/api/talento/avisos", b.dueno)).json()) as {
      avisos: unknown[];
    };
    assert.deepStrictEqual(deB.avisos, []);
  });

  it("RF-TAL-18: guardar un aviso en un local ajeno no se distingue de uno que no existe y no escribe nada", async () => {
    const antes = (await s.pg.query<{ n: number }>("select count(*)::int as n from empleo.aviso"))
      .rows[0]?.n;
    const alAjeno = await s.pedir("/api/talento/avisos", b.dueno, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(a.local),
    });
    const alInexistente = await s.pedir("/api/talento/avisos", b.dueno, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(crypto.randomUUID()),
    });
    assert.notStrictEqual(alAjeno.status, 403, "un 403 diría que ese local existe");
    assert.isAtLeast(alAjeno.status, 400);
    assert.strictEqual(alAjeno.status, alInexistente.status);
    assert.deepStrictEqual(await problema(alAjeno), await problema(alInexistente));
    const despues = (await s.pg.query<{ n: number }>("select count(*)::int as n from empleo.aviso"))
      .rows[0]?.n;
    assert.strictEqual(despues, antes);
  });
});

describe("RF-TAL-18: quien no es integrante del negocio activo, o no trae negocio, recibe 404", () => {
  it("RF-TAL-18: sin negocio activo, 404", async () => {
    const r = await s.pedir("/api/talento/avisos", { ...a.dueno, negocio: null });
    assert.strictEqual(r.status, 404);
    assert.strictEqual((await problema(r)).clave, "talento.errores.no_encontrado");
  });

  it("RF-TAL-18: con un negocio activo del que la cuenta no es integrante, 404", async () => {
    const r = await s.pedir("/api/talento/avisos", { ...a.dueno, negocio: b.negocio });
    assert.strictEqual(r.status, 404);
    assert.strictEqual((await problema(r)).clave, "talento.errores.no_encontrado");
  });

  it("RF-TAL-18: una persona sin negocio recibe 404 al querer publicar", async () => {
    const p = await s.persona();
    const r = await s.pedir(
      "/api/talento/avisos",
      { ...p, negocio: a.negocio },
      {
        metodo: "POST",
        cuerpo: cuerpoDeAviso(a.local),
      },
    );
    assert.strictEqual(r.status, 404);
  });

  it("RF-TAL-18: el 403 es solo para quien no trae sesión", async () => {
    const r = await s.pedir("/api/talento/avisos", null);
    assert.strictEqual(r.status, 403);
    assert.strictEqual((await problema(r)).clave, "talento.errores.sin_sesion");
  });
});

describe("RF-TAL-25: el panel del equipo no dice qué existe", () => {
  // Un pedido mal hecho también responde 404 a quien no ve la parte: la ruta
  // revisa el rol antes que lo que llegó en la dirección.
  const panel = [
    ["la cola", "GET", "/api/equipo/talento/revisiones", undefined],
    ["un caso", "GET", `/api/equipo/talento/revisiones/${crypto.randomUUID()}`, undefined],
    [
      "resolver un caso",
      "POST",
      `/api/equipo/talento/revisiones/${crypto.randomUUID()}/resolver`,
      { decision: "aprobar" },
    ],
    [
      "marcar una dirección",
      "POST",
      `/api/equipo/talento/negocios/${crypto.randomUUID()}/locales/${crypto.randomUUID()}/direccion`,
      { verificada: false },
    ],
    [
      "las cifras, con un período inválido",
      "GET",
      "/api/equipo/talento/cifras?periodo=siempre",
      undefined,
    ],
    [
      "los negocios, con un límite inválido",
      "GET",
      "/api/equipo/talento/negocios?limite=0",
      undefined,
    ],
    ["quién ve el panel", "GET", "/api/equipo/talento/quienes", undefined],
    [
      "lo anotado, con un límite inválido",
      "GET",
      "/api/equipo/talento/anotado?limite=0",
      undefined,
    ],
  ] as const;

  for (const [que, metodo, ruta, cuerpo] of panel) {
    it(`RF-TAL-25: ${que}, a un negocio y a una persona sin equipo, 404 con el mismo texto`, async () => {
      for (const quien of [a.dueno, await s.persona()]) {
        const r = await s.pedir(ruta, quien, { metodo, cuerpo });
        assert.strictEqual(r.status, 404, `${metodo} ${ruta}`);
        assert.strictEqual((await problema(r)).clave, "talento.errores.panel_no_encontrado");
      }
    });
  }

  it("RF-TAL-25: alguien del equipo en una sesión sin su segundo paso también recibe 404", async () => {
    const sinPaso = { ...equipo, sesion: crypto.randomUUID() };
    const r = await s.pedir("/api/equipo/talento/revisiones", sinPaso);
    assert.strictEqual(r.status, 404);
    assert.strictEqual((await problema(r)).clave, "talento.errores.panel_no_encontrado");
  });

  it("RF-TAL-25: el equipo con su segundo paso sí entra (el 404 de arriba no es una ruta rota)", async () => {
    const r = await s.pedir("/api/equipo/talento/revisiones", equipo);
    assert.strictEqual(r.status, 200);
  });

  it("RF-TAL-25: sin sesión, el panel responde 403", async () => {
    const r = await s.pedir("/api/equipo/talento/revisiones", null);
    assert.strictEqual(r.status, 403);
  });
});
