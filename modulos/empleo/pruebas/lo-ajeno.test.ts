// RF-TAL-18, RF-TAL-25 y RF-TAL-06: lo que no es de quien pregunta, no existe
// para él. Un aviso de otro negocio, un negocio del que no es integrante o el
// panel del equipo responden 404 con la misma respuesta que lo que de verdad
// no existe: un 403 le diría a quien tantea que ahí hay algo. El 403 es para
// quien no trae sesión y para quien, siendo del negocio, no trae el permiso en
// ningún local (un vendedor): ahí también lo ajeno y lo inexistente responden
// igual cuando se trata de otro negocio. Las pruebas corren las rutas del
// módulo solas, sin la app del servidor (apoyo.ts).
//
// Qué casos de sus requerimientos cubre esto y cuáles no: de RF-TAL-18 cubre
// el vendedor que intenta publicar y el encargado de otro local (con avisos;
// con postulaciones sigue en aplicaciones/servidor/pruebas), y no cubre el
// integrante suspendido ni quien postuló a su propio negocio. De RF-TAL-25
// cubre el 404 a quien no es del equipo y al rol de solo cifras (la cola); el
// resto del panel sigue en aplicaciones/servidor/pruebas/panel-del-equipo.test.ts.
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
        init: {
          metodo: "POST",
          cuerpo: { opId: crypto.randomUUID(), motivo: "termino", desde: "publicado" },
        },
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
    // Hoy responde 400 datos_invalidos: la llave foránea del local falla antes
    // que la revisión CV043 de empleo.guardar_aviso. El contrato de la ruta
    // promete 404; cuando se corrija (la ruta es de #552), esta prueba pasa a
    // pedir 404. Lo que no puede ser es un 403 (diría que el local existe) ni un
    // 500 (un fallo de la base que se vería igual en los dos casos).
    assert.strictEqual(alAjeno.status, 400);
    const delAjeno = await problema(alAjeno);
    assert.strictEqual(delAjeno.clave, "talento.errores.datos_invalidos");
    assert.strictEqual(alAjeno.status, alInexistente.status);
    assert.deepStrictEqual(delAjeno, await problema(alInexistente));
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

  it("RF-TAL-18: el 403 es para quien no trae sesión", async () => {
    const r = await s.pedir("/api/talento/avisos", null);
    assert.strictEqual(r.status, 403);
    assert.strictEqual((await problema(r)).clave, "talento.errores.sin_sesion");
  });
});

describe("RF-TAL-18: quien no trae el permiso queda fuera, aunque sea del negocio", () => {
  // El dueño trae los permisos de Talento en todos sus locales, así que con él
  // solo, una ruta que olvide revisar el permiso pasaría igual. Aquí piden un
  // vendedor (ningún permiso de Talento) y un encargado de otro local.
  let l2: string;
  let vendedor: Quien;
  let encargadoDeL2: Quien;
  const inexistente = () => crypto.randomUUID();

  beforeAll(async () => {
    l2 = await s.localNuevo(a);
    vendedor = await s.integrante(a, "vendedor", a.local);
    encargadoDeL2 = await s.integrante(a, "encargado", l2);
  });

  const sobreUnAviso = [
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
        init: {
          metodo: "POST",
          cuerpo: { opId: crypto.randomUUID(), motivo: "termino", desde: "publicado" },
        },
      }),
    ],
  ] as const;

  // Un vendedor ve lo mismo de un aviso del negocio que de uno que no existe
  // solo al leerlo. Al cambiarlo, publicarlo o cerrarlo recibe 403 sin_permiso
  // por un aviso de su negocio y 404 por uno que no existe: la ruta busca el
  // aviso antes de revisar el permiso. Es lo que hoy hace el servidor (y lo que
  // fija integrantes-que-publican.test.ts); lo dice a un integrante que ya
  // sabe de los avisos de su propio negocio, no a otro negocio. Si la ruta pasa
  // a revisar el permiso primero, esta prueba pide el mismo 403 en los dos casos.
  for (const [que, armar] of sobreUnAviso)
    it(`RF-TAL-18: al intentar ${que}, un vendedor del negocio no lo logra`, async () => {
      const ajeno = armar(aviso);
      const r = await s.pedir(ajeno.ruta, vendedor, ajeno.init);
      const falso = armar(inexistente());
      const f = await s.pedir(falso.ruta, vendedor, falso.init);
      if (que === "leerlo") {
        assert.strictEqual(r.status, 404);
        assert.deepStrictEqual(await problema(r), await problema(f));
      } else {
        assert.strictEqual(r.status, 403);
        assert.strictEqual((await problema(r)).clave, "talento.errores.sin_permiso");
        assert.strictEqual(f.status, 404);
      }
    });

  for (const [que, armar] of sobreUnAviso)
    it(`RF-TAL-18: al intentar ${que}, un encargado de otro local recibe 404 igual que con un aviso que no existe`, async () => {
      const ajeno = armar(aviso);
      const r = await s.pedir(ajeno.ruta, encargadoDeL2, ajeno.init);
      assert.strictEqual(r.status, 404);
      const falso = armar(inexistente());
      const f = await s.pedir(falso.ruta, encargadoDeL2, falso.init);
      assert.deepStrictEqual(await problema(r), await problema(f));
    });

  it("RF-TAL-18: «mis avisos» llega vacío al vendedor y al encargado de otro local", async () => {
    for (const quien of [vendedor, encargadoDeL2]) {
      const r = await s.pedir("/api/talento/avisos", quien);
      assert.strictEqual(r.status, 200);
      assert.deepStrictEqual(((await r.json()) as { avisos: unknown[] }).avisos, []);
    }
  });

  it("RF-TAL-18: un vendedor que intenta publicar un aviso nuevo recibe 403 y no escribe nada", async () => {
    const antes = (await s.pg.query<{ n: number }>("select count(*)::int as n from empleo.aviso"))
      .rows[0]?.n;
    const r = await s.pedir("/api/talento/avisos", vendedor, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(a.local),
    });
    assert.strictEqual(r.status, 403);
    assert.strictEqual((await problema(r)).clave, "talento.errores.sin_permiso");
    const despues = (await s.pg.query<{ n: number }>("select count(*)::int as n from empleo.aviso"))
      .rows[0]?.n;
    assert.strictEqual(despues, antes);
  });

  it("RF-TAL-18: el encargado de L2 no publica en el local L1 y sí en el suyo, donde solo él ve su aviso", async () => {
    const enElDeOtro = await s.pedir("/api/talento/avisos", encargadoDeL2, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(a.local),
    });
    assert.include([403, 404], enElDeOtro.status);
    const suyo = cuerpoDeAviso(l2);
    const creado = await s.pedir("/api/talento/avisos", encargadoDeL2, {
      metodo: "POST",
      cuerpo: suyo,
    });
    assert.strictEqual(creado.status, 201);
    const mios = (await (await s.pedir("/api/talento/avisos", encargadoDeL2)).json()) as {
      avisos: { id: string }[];
    };
    assert.deepStrictEqual(
      mios.avisos.map((x) => x.id),
      [suyo.id],
    );
    assert.strictEqual(
      (await s.pedir(`/api/talento/avisos/${suyo.id}`, encargadoDeL2)).status,
      200,
    );
    // El vendedor del L1 sigue sin ver el aviso del L2, y el dueño lo ve.
    assert.strictEqual((await s.pedir(`/api/talento/avisos/${suyo.id}`, vendedor)).status, 404);
    assert.strictEqual((await s.pedir(`/api/talento/avisos/${suyo.id}`, a.dueno)).status, 200);
  });

  it("RF-TAL-18: quien no trae el permiso en su negocio recibe lo mismo por un local de otro negocio que por uno que no existe", async () => {
    const sinPermisoEnB = await s.integrante(b, "vendedor", b.local);
    const alAjeno = await s.pedir("/api/talento/avisos", sinPermisoEnB, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(a.local),
    });
    const alInexistente = await s.pedir("/api/talento/avisos", sinPermisoEnB, {
      metodo: "POST",
      cuerpo: cuerpoDeAviso(inexistente()),
    });
    assert.strictEqual(alAjeno.status, 403);
    assert.strictEqual(alAjeno.status, alInexistente.status);
    assert.deepStrictEqual(await problema(alAjeno), await problema(alInexistente));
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

  it("RF-TAL-06: alguien del equipo en una sesión sin su segundo paso no ve la cola y recibe 404", async () => {
    const sinPaso = { ...equipo, sesion: crypto.randomUUID() };
    const r = await s.pedir("/api/equipo/talento/revisiones", sinPaso);
    assert.strictEqual(r.status, 404);
    assert.strictEqual((await problema(r)).clave, "talento.errores.panel_no_encontrado");
  });

  it("RF-TAL-25: quien solo ve las cifras no recibe la cola, ni el caso, ni resolverlo, pero las cifras no le responden «no existe»", async () => {
    const soloCifras = await s.equipo("solo_cifras");
    for (const [metodo, ruta, cuerpo] of [
      ["GET", "/api/equipo/talento/revisiones", undefined],
      ["GET", `/api/equipo/talento/revisiones/${crypto.randomUUID()}`, undefined],
      [
        "POST",
        `/api/equipo/talento/revisiones/${crypto.randomUUID()}/resolver`,
        { decision: "aprobar" },
      ],
    ] as const) {
      const r = await s.pedir(ruta, soloCifras, { metodo, cuerpo });
      assert.strictEqual(r.status, 404, `${metodo} ${ruta}`);
      assert.strictEqual((await problema(r)).clave, "talento.errores.panel_no_encontrado");
    }
    // Las cifras sí son suyas: no le responden «no existe». (Sin ningún aviso
    // de un país, la base no tiene de dónde sumar y responde 503; esa parte la
    // cubre aplicaciones/servidor/pruebas/panel-del-equipo.test.ts.)
    const cifras = await s.pedir("/api/equipo/talento/cifras?periodo=semana", soloCifras);
    assert.notStrictEqual(cifras.status, 404);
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
