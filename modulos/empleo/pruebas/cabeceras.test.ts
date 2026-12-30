// RF-TAL-07: lo público se puede guardar en el borde y nada más. La lista, la
// ficha y los catálogos dicen cuántos segundos se guardan, y ese número lo da
// el entorno (segundosEnElBorde), no el código. Reportar y contar una visita
// nunca se guardan, ni cuando fallan. Lo privado: su «private, no-store» lo
// pone la app del servidor a todo lo que está fuera de /api/talento/publico
// (aplicaciones/servidor), no este módulo; aquí solo se comprueba lo que el
// módulo sí controla.
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  type Negocio,
  ORIGEN_DE_LA_WEB,
  type Quien,
  type ServidorDeEmpleo,
  servidorDeEmpleo,
} from "./apoyo.ts";

describe("RF-TAL-07: lo público dice cuánto se guarda en el borde", () => {
  let s: ServidorDeEmpleo;
  let n: Negocio;
  let equipo: Quien;
  let visible: string;

  beforeAll(async () => {
    s = await servidorDeEmpleo({ segundosEnElBorde: 120 });
    n = await s.negocioNuevo();
    equipo = await s.equipo();
    visible = await s.avisoVisible(n, equipo);
  });
  afterAll(async () => {
    await s.pg.close();
  });

  for (const [que, ruta] of [
    ["los catálogos", () => "/api/talento/publico/catalogos"],
    // RF-TAL-32: la lista de distritos de un país, aunque aún esté vacía.
    ["la lista de distritos de un país", () => "/api/talento/publico/paises/XA/distritos"],
    ["la lista", () => "/api/talento/publico/avisos"],
    ["la ficha de un aviso a la vista", () => `/api/talento/publico/avisos/${visible}`],
  ] as const)
    it(`RF-TAL-07: ${que} se guardan los segundos que da el entorno, para todos`, async () => {
      const r = await s.pedir(ruta());
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.headers.get("cache-control"), "public, max-age=120, s-maxage=120");
    });

  it("RF-TAL-07: con una cuenta abierta, la lista pública sigue siendo la misma para todos", async () => {
    const r = await s.pedir("/api/talento/publico/avisos", n.dueno);
    assert.strictEqual(r.headers.get("cache-control"), "public, max-age=120, s-maxage=120");
    const anonima = await s.pedir("/api/talento/publico/avisos");
    assert.deepStrictEqual(await r.json(), await anonima.json());
  });

  it("RF-TAL-07: un aviso que no está a la vista responde 404 sin que el borde lo guarde", async () => {
    const borrador = crypto.randomUUID();
    const r = await s.pedir(`/api/talento/publico/avisos/${borrador}`);
    assert.strictEqual(r.status, 404);
    assert.notInclude(r.headers.get("cache-control") ?? "", "public");
  });

  it("RF-TAL-07: una lista con un cursor roto responde 400 sin que el borde la guarde", async () => {
    const r = await s.pedir("/api/talento/publico/avisos?cursor=basura");
    assert.strictEqual(r.status, 400);
    assert.notInclude(r.headers.get("cache-control") ?? "", "public");
  });

  it("RF-TAL-07: reportar nunca se guarda, ni cuando sale bien ni cuando falla", async () => {
    const catalogos = (await (await s.pedir("/api/talento/publico/catalogos")).json()) as {
      motivosDeReporte: { codigo: string }[];
    };
    const motivo = catalogos.motivosDeReporte[0]?.codigo as string;
    const ruta = `/api/talento/publico/avisos/${visible}/reportes`;
    const bien = await s.pedir(ruta, null, {
      metodo: "POST",
      cuerpo: { opId: crypto.randomUUID(), motivo },
    });
    assert.strictEqual(bien.status, 202);
    assert.strictEqual(bien.headers.get("cache-control"), "private, no-store");
    const malo = await s.pedir(ruta, null, {
      metodo: "POST",
      cuerpo: { opId: crypto.randomUUID(), motivo: "no_es_un_motivo" },
    });
    assert.isAtLeast(malo.status, 400);
    assert.strictEqual(malo.headers.get("cache-control"), "private, no-store");
    const ajeno = await s.pedir(
      `/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`,
      null,
      {
        metodo: "POST",
        cuerpo: { opId: crypto.randomUUID(), motivo },
      },
    );
    assert.strictEqual(ajeno.status, 404);
    assert.strictEqual(ajeno.headers.get("cache-control"), "private, no-store");
  });

  it("RF-TAL-31: la cabecera de un enlace a lo que no está a la vista lleva la imagen del origen de la web", async () => {
    // El aviso a la vista no entra aquí: su cabecera escribe el sueldo con el
    // formato del país, y el país de estas pruebas no tiene uno. Ese caso lo
    // prueba el servidor (aplicaciones/servidor/pruebas/cabeceras.test.ts).
    assert.match(ORIGEN_DE_LA_WEB, /^https:\/\/[^/]+$/);
    const r = await s.pedir(`/api/talento/publico/cabeceras/${crypto.randomUUID()}`);
    assert.strictEqual(r.status, 200);
    const { visible: aLaVista, cabecera } = (await r.json()) as {
      visible: boolean;
      cabecera: string;
    };
    assert.isFalse(aLaVista);
    assert.include(cabecera, `${ORIGEN_DE_LA_WEB}/`);
    assert.notInclude(cabecera, "undefined");
  });

  it("RF-TAL-24: contar una visita responde 204 sin cuerpo y sin guardarse, aunque no se cuente", async () => {
    const r = await s.pedir("/api/talento/visitas", null, {
      metodo: "POST",
      cuerpo: { pagina: "avisos" },
    });
    assert.strictEqual(r.status, 204);
    assert.strictEqual(r.headers.get("cache-control"), "private, no-store");
    assert.strictEqual(await r.text(), "");
  });

  it("RF-TAL-61: contar una vista responde 204 sin cuerpo y sin guardarse, aunque no se cuente", async () => {
    for (const id of [crypto.randomUUID(), "cocinero-lima-abc234", "x"]) {
      const r = await s.pedir(`/api/talento/publico/avisos/${id}/vista`, null, { metodo: "POST" });
      assert.strictEqual(r.status, 204, id);
      assert.strictEqual(r.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(await r.text(), "");
    }
  });

  it("RF-TAL-07: lo privado del módulo no pide guardarse: sin cache-control, o «private, no-store»", async () => {
    // La app del servidor le pone «private, no-store» a todo lo que está fuera
    // de /api/talento/publico (aplicaciones/servidor); aquí se comprueba que el
    // módulo no se lo estorbe con un max-age, un s-maxage o un «public» propio.
    const privadas: [string, Quien, number][] = [
      ["/api/talento/avisos", n.dueno, 200],
      [`/api/talento/avisos/${visible}`, n.dueno, 200],
      ["/api/equipo/talento/revisiones", equipo, 200],
      ["/api/equipo/talento/revisiones", n.dueno, 404],
    ];
    for (const [ruta, quien, status] of privadas) {
      const r = await s.pedir(ruta, quien);
      assert.strictEqual(r.status, status, ruta);
      const cache = r.headers.get("cache-control");
      assert.isTrue(
        cache === null || cache === "private, no-store",
        `${ruta} dice «${cache}»: lo privado no pide guardarse`,
      );
    }
  });
});

describe("RF-TAL-07: sin que el entorno diga otra cosa, el borde guarda 60 segundos", () => {
  it("RF-TAL-07: la lista pública sale con el tiempo de fábrica", async () => {
    const s = await servidorDeEmpleo();
    try {
      const r = await s.pedir("/api/talento/publico/avisos");
      assert.strictEqual(r.headers.get("cache-control"), "public, max-age=60, s-maxage=60");
    } finally {
      await s.pg.close();
    }
  });
});
