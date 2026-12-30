// R43, T4 y T5 (RF-TAL-51, RF-TAL-40, RF-TAL-18): GET /api/talento/avisos por grupos y por páginas. Los números de
// cada filtro cuentan todos los avisos de los locales de la persona, también los que la página no trajo. Los avisos
// de cada situación se copian de uno publicado de verdad, para no pasar por la aprobación del equipo en cada uno.
import { MisAvisos } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  type Persona,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
let g: Negocio;
let publicado: string;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
  g = await negocio(e);
  publicado = await avisoVisible(e, g);
});

type Situacion = "borrador" | "en_revision" | "publicado" | "pausado" | "rechazado" | "cerrado";
let creados = 0;

/** Una copia del aviso publicado, con otra situación y otro vencimiento (una expresión de SQL). */
async function copia(situacion: Situacion, vence = "now() + interval '20 days'", local?: string) {
  const id = crypto.randomUUID();
  creados += 1;
  await e.dueno(`do $$ begin
    perform set_config('session_replication_role', 'replica', true);
    insert into empleo.aviso select (jsonb_populate_record(a, jsonb_build_object(
        'id', '${id}', 'situacion', '${situacion}', 'vence_en', ${vence},
        'publicado_en', now() - interval '60 days',
        'motivo_del_equipo', ${situacion === "rechazado" ? "'otro'" : "null"},
        'establecimiento_id', coalesce(${local ? `'${local}'` : "null"}, a.establecimiento_id::text),
        'creado_en', now() + interval '${creados} seconds'))).*
      from empleo.aviso a where a.id = '${publicado}';
  end $$`);
  return id;
}

const pedir = (q: Persona, query = "") => q.n.pedir(`/api/talento/avisos${query}`);
async function lista(q: Persona, query = "") {
  const r = await pedir(q, query);
  expect(r.status, await r.clone().text()).toBe(200);
  return MisAvisos.parse(await r.json());
}
const ids = (l: Awaited<ReturnType<typeof lista>>) => l.avisos.map((a) => a.id).sort();

describe("RF-TAL-51: los filtros de Mis avisos y sus números", () => {
  it("RF-TAL-51: un abierto y tres cerrados dan 1, 0, 3 y 4, y al entrar se ve el abierto", async () => {
    for (let i = 0; i < 3; i++) await copia("cerrado");
    const l = await lista(g);
    expect(l.cuentas).toEqual({ abiertos: 1, porVencer: 0, cerrados: 3, todos: 4 });
    expect(l.grupo).toBe("abiertos");
    expect(ids(l)).toEqual([publicado]);
    expect((await lista(g, "?grupo=cerrados")).avisos).toHaveLength(3);
    expect((await lista(g, "?grupo=todos")).avisos).toHaveLength(4);
  });

  it("RF-TAL-51: sin abiertos llegan todos; sin ningún aviso, ninguno y ceros", async () => {
    await e.dueno(`do $$ begin
      perform set_config('session_replication_role', 'replica', true);
      update empleo.aviso set situacion = 'cerrado' where id = '${publicado}'; end $$`);
    const l = await lista(g);
    expect(l.grupo).toBe("todos");
    expect(ids(l)).toEqual([publicado]);
    const nuevo = await lista(await negocio(e));
    expect(nuevo).toMatchObject({
      avisos: [],
      siguiente: null,
      cuentas: { abiertos: 0, porVencer: 0, cerrados: 0, todos: 0 },
    });
  });

  it("RF-TAL-51: el borrador, el que está en revisión, el pausado y el no publicado van en Abiertos, y ninguno por vencer", async () => {
    // La fecha de cuando salió, ya pasada: guardar un aviso lo vuelve borrador y se la deja.
    const vieja = "now() - interval '3 days'";
    const suyos = [
      publicado,
      await copia("borrador", vieja),
      await copia("en_revision", vieja),
      await copia("rechazado", vieja),
      await copia("pausado", "now() + interval '2 days'"),
    ].sort();
    const l = await lista(g);
    expect(l.cuentas).toEqual({ abiertos: 5, porVencer: 0, cerrados: 0, todos: 5 });
    expect(ids(l)).toEqual(suyos);
    for (const a of l.avisos) expect(a.vencido).toBe(false);
  });

  it("RF-TAL-51: vencido va en Cerrados, publicado o pausado, y lo dice", async () => {
    const pasada = "now() - interval '1 minute'";
    const vencidos = [await copia("publicado", pasada), await copia("pausado", pasada)].sort();
    const l = await lista(g, "?grupo=cerrados");
    expect(ids(l)).toEqual(vencidos);
    for (const a of l.avisos) expect([a.vencido, a.diasParaVencer]).toEqual([true, null]);
    expect(ids(await lista(g))).toEqual([publicado]);
  });

  it("RF-TAL-51: por vencer, con cinco días o menos a la hora del local, y sale también en Abiertos", async () => {
    // El fin del día del local, dentro de n días: por calendario, no por horas.
    const alFinalDelDia = (n: number) =>
      `((now() at time zone 'America/Lima')::date + ${n + 1})::timestamp at time zone 'America/Lima' - interval '1 second'`;
    const hoy = await copia("publicado", alFinalDelDia(0));
    const manana = await copia("publicado", alFinalDelDia(1));
    const cinco = await copia("publicado", alFinalDelDia(5));
    const seis = await copia("publicado", alFinalDelDia(6));
    const l = await lista(g, "?grupo=por_vencer");
    expect(Object.fromEntries(l.avisos.map((a) => [a.id, a.diasParaVencer]))).toEqual({
      [hoy]: 0,
      [manana]: 1,
      [cinco]: 5,
    });
    for (const a of l.avisos) expect([a.porVencer, a.zonaHoraria]).toEqual([true, "America/Lima"]);
    expect(l.cuentas).toMatchObject({ porVencer: 3, abiertos: 5 });
    const abiertos = await lista(g);
    expect(ids(abiertos)).toEqual([publicado, hoy, manana, cinco, seis].sort());
    expect(abiertos.avisos.find((a) => a.id === seis)?.porVencer).toBe(false);
  });

  it("RF-TAL-51: el día se cuenta en la zona del local, no en la de otro lugar", async () => {
    // En la zona 14 horas adelante, el mismo instante puede ser ya el día siguiente.
    const vence = `((now() at time zone 'Pacific/Kiritimati')::date + 2)::timestamp at time zone 'Pacific/Kiritimati' - interval '1 second'`;
    await e.dueno(
      "update nucleo.establecimiento set zona_horaria = 'Pacific/Kiritimati' where id = $1",
      [g.localId],
    );
    const id = await copia("publicado", vence);
    const a = (await lista(g, "?grupo=por_vencer")).avisos.find((x) => x.id === id);
    expect([a?.diasParaVencer, a?.zonaHoraria]).toEqual([1, "Pacific/Kiritimati"]);
  });

  it("RF-TAL-51: un filtro que no existe es 400", async () => {
    expect((await pedir(g, "?grupo=otro")).status).toBe(400);
  });
});

describe("RF-TAL-40 y RF-TAL-51: Mis avisos por páginas", () => {
  it("RF-TAL-40: con más de una página por filtro, cada aviso llega una vez, y las cuentas van en la primera", async () => {
    const cerrados: string[] = [];
    for (let i = 0; i < 5; i++) cerrados.push(await copia("cerrado"));
    const abierto = await copia("borrador");
    const vistos: string[] = [];
    let cursor = "";
    let paginas = 0;
    do {
      const l = await lista(g, `?grupo=cerrados&limite=2${cursor}`);
      expect(l.cuentas === null).toBe(paginas > 0);
      if (paginas === 0)
        expect(l.cuentas).toEqual({ abiertos: 2, porVencer: 0, cerrados: 5, todos: 7 });
      vistos.push(...l.avisos.map((a) => a.id));
      cursor = l.siguiente ? `&cursor=${encodeURIComponent(l.siguiente)}` : "";
      paginas += 1;
      // Uno nuevo a mitad de camino no desordena lo que sigue.
      if (paginas === 1) await copia("cerrado");
    } while (cursor !== "" && paginas < 9);
    // Del más nuevo al más viejo.
    expect(vistos).toEqual([...cerrados].reverse());
    expect(vistos).not.toContain(abierto);
    expect(paginas).toBe(3);
  });

  it("RF-TAL-40: un cursor que no vale es 400, y un límite fuera de rango también", async () => {
    for (const q of ["?cursor=cualquiera", "?limite=0", "?limite=51"])
      expect((await pedir(g, q)).status, q).toBe(400);
  });

  it("RF-TAL-40: un cursor con una fecha o un id que la base no entiende es 400, no una falla nuestra", async () => {
    const ID = "00000000-0000-4000-8000-000000000000";
    for (const crudo of [
      `Foo 1|${ID}`,
      `2026-02-30|${ID}`,
      `2026-02-30T10:00:00.000000Z|${ID}`,
      `2026-12-23|${ID}`,
      `0000-01-01T00:00:00.000000Z|${ID}`,
      `2026-12-23T10:00:00.000000Z|${"-".repeat(36)}`,
    ]) {
      const c = Buffer.from(crudo).toString("base64url");
      expect((await pedir(g, `?cursor=${c}`)).status, crudo).toBe(400);
      expect((await g.n.pedir(`/api/talento/publico/avisos?cursor=${c}`)).status, crudo).toBe(400);
    }
  });

  it("RF-TAL-40 y RF-TAL-39: los números de quienes postularon llegan en cada página", async () => {
    await copia("cerrado");
    const primera = await lista(g, "?grupo=todos&limite=1");
    const segunda = await lista(
      g,
      `?grupo=todos&limite=1&cursor=${encodeURIComponent(primera.siguiente ?? "")}`,
    );
    for (const l of [primera, segunda])
      expect(l.avisos.map((a) => [a.postularon, a.esperanRespuesta, a.leEscribieron])).toEqual([
        [0, 0, 0],
      ]);
  });
});

describe("RF-TAL-18 y RF-TAL-51: cada quien, sus locales", () => {
  it("RF-TAL-18: el encargado no ve ni cuenta los avisos de otro local; un vendedor, ninguno; otro negocio, nada", async () => {
    const otro = crypto.randomUUID();
    await e.dueno(`do $$ begin
      perform set_config('session_replication_role', 'replica', true);
      insert into nucleo.establecimiento select (jsonb_populate_record(x, jsonb_build_object('id', '${otro}', 'nombre', 'Segundo local'))).*
        from nucleo.establecimiento x where x.id = '${g.localId}'; end $$`);
    for (let i = 0; i < 3; i++) await copia("cerrado", undefined, otro);
    const suyo = await copia("cerrado");
    const encargado = await integrante(e, g, "encargado");
    await e.dueno(
      `update identidad.asignacion set establecimiento_id = $2 where tenant_id = $1 and membresia_id in
         (select id from identidad.membresia where tenant_id = $1 and cuenta_id = $3)`,
      [g.negocioId, g.localId, encargado.cuenta],
    );
    const l = await lista(encargado, "?grupo=todos");
    expect(l.cuentas).toEqual({ abiertos: 1, porVencer: 0, cerrados: 1, todos: 2 });
    expect(ids(l)).toEqual([publicado, suyo].sort());
    // De a uno por página: en ninguna aparece uno de otro local.
    const porPaginas: string[] = [];
    let cursor: string | null = "";
    while (cursor !== null) {
      const p: Awaited<ReturnType<typeof lista>> = await lista(
        encargado,
        `?grupo=todos&limite=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      porPaginas.push(...ids(p));
      expect(porPaginas.length).toBeLessThanOrEqual(2);
      cursor = p.siguiente;
    }
    expect(porPaginas.sort()).toEqual([publicado, suyo].sort());
    expect((await lista(g, "?grupo=todos")).cuentas?.todos).toBe(5);
    const nada = { abiertos: 0, porVencer: 0, cerrados: 0, todos: 0 };
    expect((await lista(await integrante(e, g, "vendedor"))).cuentas).toEqual(nada);
    expect((await lista(await negocio(e), "?grupo=todos")).cuentas).toEqual(nada);
  });
});
