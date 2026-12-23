// R24, elegir en qué negocio entrar, a la vez que otra operación (RF-TAL-02,
// RNF-SEG-01). Sobre la imagen de Supabase: la espera por el candado es la de
// verdad, y los tiempos son los del servidor (portero.ts, ESPERA_POR_UN_CANDADO).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { Navegador, perfil, permitirAlta } from "../apoyo.ts";
import { negocio } from "../postulaciones-apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let e: TalentoEnSupabase;
let real: Conexion;
let app: ReturnType<typeof crearApp>;
/** Lo que pasa, una sola vez, después de que un pedido leyó la lista y antes de lo que sigue. */
let trasLeerLaLista: (() => Promise<void>) | null = null;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await talentoEnSupabase(google);
  real = await conexionPostgres(
    `postgres://prueba_servidor:prueba@${e.b.base}`,
    `postgres://prueba_autenticacion:prueba@${e.b.base}`,
  );
  app = crearApp({
    entorno: e.entorno,
    conexion: {
      ...real,
      async enTransaccion(fn) {
        let leyo = false;
        const r = await real.enTransaccion((tx) =>
          fn({
            consultar(sql, params) {
              if (sql.includes("identidad.negocios_de_la_cuenta()")) leyo = true;
              return tx.consultar(sql, params);
            },
          }),
        );
        if (leyo && trasLeerLaLista) {
          const hacer = trasLeerLaLista;
          trasLeerLaLista = null;
          await hacer();
        }
        return r;
      },
    },
  });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await real?.cerrar();
  await e?.cerrar();
  await google?.cerrar();
});

it("RF-TAL-02: si al entrar al único se cruza con otra operación, dice que falta elegir; el pedido siguiente entra", async () => {
  const g = await negocio(e);
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const primera = new Navegador(app);
  await primera.entrar(google, p);
  const { id } = (await (await primera.pedir("/api/cuenta")).json()) as { id: string };
  await e.dueno(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocioId, crypto.randomUUID(), id],
  );
  const n = new Navegador(app);
  await n.entrar(google, p);

  // Otra operación traba la tabla de las membresías, como una migración, entre
  // que la cuenta leyó su único negocio y que intentó entrar.
  let soltar = () => {};
  let fin: Promise<unknown> = Promise.resolve();
  trasLeerLaLista = async () => {
    const t = transaccionDetenida(
      e.b.dueno,
      (tx) => tx`lock table identidad.membresia in access exclusive mode`,
    );
    soltar = t.seguir;
    fin = t.p;
    await t.llego;
  };
  const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const r = await n.pedir("/api/cuenta");
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toMatchObject({ negocioActivo: null, negocioPorElegir: true });
    expect(aviso).toHaveBeenCalledTimes(1);
  } finally {
    aviso.mockRestore();
    soltar();
    await fin;
  }
  expect(await (await n.pedir("/api/cuenta")).json()).toMatchObject({
    negocioActivo: g.negocioId,
    negocioPorElegir: false,
  });
});

describe("RF-TAL-18: elegir un negocio mientras le dan de baja", () => {
  it("RF-TAL-18: aunque la sesión lo alcance a anotar, el negocio no se abre", async () => {
    const [a, b] = [await negocio(e), await negocio(e)];
    const p = perfil();
    await permitirAlta((q, v) => e.dueno(q, v), p.email);
    const n = new Navegador(e.app);
    await n.entrar(google, p);
    const { id } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    for (const g of [a, b])
      await e.dueno(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
        [g.negocioId, crypto.randomUUID(), id],
      );
    // La baja ya está escrita y sin confirmar cuando la persona elige.
    const baja = transaccionDetenida(
      e.b.dueno,
      (t) =>
        t`update identidad.membresia set situacion = 'de_baja' where tenant_id = ${a.negocioId} and cuenta_id = ${id}`,
    );
    await baja.llego;
    const elegida = n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: a.negocioId }),
    });
    expect((await elegida).status).toBe(200);
    baja.seguir();
    await baja.p;
    expect((await n.pedir("/api/negocio")).status).toBe(404);
    const lista = (await (await n.pedir("/api/negocios")).json()) as { negocios: { id: string }[] };
    expect(lista.negocios.map((x) => x.id)).toEqual([b.negocioId]);
  });
});
