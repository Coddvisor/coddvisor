// Abrir el negocio por el servidor, y elegirlo como negocio activo.

import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Navegador,
  negocioDePrueba,
  perfil,
  permitirAlta,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  s = await servidorEnPGlite();
});

async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}
const contar = (sql: string, params: unknown[] = []) =>
  comoDueno(async () =>
    Number((await s.pg.query<{ n: string }>(`select count(*) as n ${sql}`, params)).rows[0]?.n),
  );

async function personaQueEntro(): Promise<Navegador> {
  const p = perfil();
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  return n;
}

describe("RF-TAL-02: abrir mi negocio por el servidor", () => {
  it("RF-TAL-02: abrir mi negocio crea la empresa, el local y el dueño principal; el mismo op_id no abre dos", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const primera = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(primera.status).toBe(201);
    const cuerpo = (await primera.json()) as { negocioId: string };
    // Repetir con el mismo op_id responde lo mismo y no abre otro.
    const segunda = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(segunda.status).toBe(201);
    expect(await segunda.json()).toEqual(cuerpo);
    expect(await contar("from nucleo.tenant")).toBe(1);
    expect(await contar("from nucleo.empresa where tenant_id = $1", [cuerpo.negocioId])).toBe(1);
    expect(
      await contar("from nucleo.establecimiento where tenant_id = $1", [cuerpo.negocioId]),
    ).toBe(1);
    expect(
      await contar("from identidad.membresia where tenant_id = $1 and es_principal", [
        cuerpo.negocioId,
      ]),
    ).toBe(1);
    // Queda como su negocio activo, y lo ve.
    const cuenta = (await (await n.pedir("/api/cuenta")).json()) as { negocioActivo: string };
    expect(cuenta.negocioActivo).toBe(cuerpo.negocioId);
    const mio = await n.pedir("/api/negocio");
    expect(mio.status).toBe(200);
    expect(await mio.json()).toMatchObject({
      id: cuerpo.negocioId,
      nombre: pedido.nombre,
      empresa: pedido.empresa,
      locales: [
        {
          nombre: pedido.local.nombre,
          direccion: pedido.local.direccion,
          distrito: pedido.local.distrito,
        },
      ],
    });
  });

  it("RF-TAL-02: el local se abre con el nombre de su distrito, sin su código", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({
        ...pedido,
        local: { ...pedido.local, distrito: "San Juan de Lurigancho" },
      }),
    });
    expect(r.status).toBe(201);
    const { negocioId } = (await r.json()) as { negocioId: string };
    const local = await comoDueno(() =>
      s.pg.query<{ distrito: string; division_territorial: string | null }>(
        "select distrito, division_territorial from nucleo.establecimiento where tenant_id = $1",
        [negocioId],
      ),
    );
    expect(local.rows).toEqual([
      { distrito: "San Juan de Lurigancho", division_territorial: null },
    ]);
  });

  it("RF-TAL-02: sin distrito no abre nada y responde con su clave", async () => {
    const n = await personaQueEntro();
    const pedido = negocioDePrueba();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...pedido, local: { ...pedido.local, distrito: " " } }),
    });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.datos_invalidos");
    expect(await contar("from nucleo.tenant")).toBe(0);
  });

  it("RF-TAL-02: un pedido inválido no abre nada y responde con su clave", async () => {
    const n = await personaQueEntro();
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...negocioDePrueba(), opId: "no-es-un-uuid" }),
    });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.datos_invalidos");
    expect(await contar("from nucleo.tenant")).toBe(0);
  });

  it("RF-TAL-02: elegir un negocio ajeno responde 404, como si no existiera", async () => {
    const duena = await personaQueEntro();
    const { negocioId } = (await (
      await duena.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioDePrueba()),
      })
    ).json()) as { negocioId: string };
    const ajena = await personaQueEntro();
    const r = await ajena.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(r.status).toBe(404);
    expect(((await r.json()) as { clave: string }).clave).toBe("identidad.errores.no_encontrado");
    const sinNegocio = await ajena.pedir("/api/negocio");
    expect(sinNegocio.status).toBe(404);
    // La dueña sí lo elige.
    const ok = await duena.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(ok.status).toBe(200);
  });
});

describe("RF-TAL-02: al volver a entrar, el negocio sigue ahí", () => {
  /** La misma persona de Google, desde un navegador sin cookies. */
  async function entrarDeNuevo(p: ReturnType<typeof perfil>): Promise<Navegador> {
    const n = new Navegador(s.app);
    await n.entrar(google, p);
    return n;
  }
  async function conAlta(): Promise<{ p: ReturnType<typeof perfil>; n: Navegador }> {
    const p = perfil();
    await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
    return { p, n: await entrarDeNuevo(p) };
  }
  async function abrir(n: Navegador): Promise<string> {
    const r = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(negocioDePrueba()),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    return ((await r.json()) as { negocioId: string }).negocioId;
  }
  const activo = async (n: Navegador) =>
    ((await (await n.pedir("/api/cuenta")).json()) as { negocioActivo: string | null })
      .negocioActivo;

  it("RF-TAL-02: quien ya abrió su negocio y entra otra vez lo ve sin volver a registrarlo", async () => {
    const { p, n } = await conAlta();
    const negocioId = await abrir(n);
    const otro = await entrarDeNuevo(p);
    expect(await activo(otro)).toBe(negocioId);
    const mio = await otro.pedir("/api/negocio");
    expect(mio.status).toBe(200);
    expect(await mio.json()).toMatchObject({ id: negocioId });
  });

  it("RF-TAL-02: con dos negocios, al volver entra al que usó por último", async () => {
    const { p, n } = await conAlta();
    const primero = await abrir(n);
    await abrir(n);
    const elegido = await n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: primero }),
    });
    expect(elegido.status).toBe(200);
    expect(await activo(await entrarDeNuevo(p))).toBe(primero);
  });

  it("RF-TAL-02: sin negocio no se elige ninguno, ni el de otra persona", async () => {
    const duena = await conAlta();
    await abrir(duena.n);
    const { n } = await conAlta();
    expect(await activo(n)).toBeNull();
    expect((await n.pedir("/api/negocio")).status).toBe(404);
  });

  it("RF-TAL-02: con la sesión abierta antes de abrir el negocio en otro equipo, también lo ve", async () => {
    const { p, n: celular } = await conAlta();
    expect(await activo(celular)).toBeNull();
    const negocioId = await abrir(await entrarDeNuevo(p));
    expect(await activo(celular)).toBe(negocioId);
  });
});
