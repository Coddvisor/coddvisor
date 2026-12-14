// Los medios de cobro y los módulos con dos conexiones a la vez (RF-CAJ-01,
// RF-REG-03, RF-NEG-05), sobre la imagen de Supabase. Cada conexión entra como
// el servidor, con su mismo lock_timeout. Donde importa el orden, se fuerza: se
// espera a que el segundo esté trabado antes de soltar al primero.
import { ESPERA_POR_UN_CANDADO } from "@coddvisor/identidad/servidor";
import { sembrarPeru } from "@coddvisor/pais-pe";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let app: postgres.Sql;
const entorno = entornoDePrueba();
const uuid = () => crypto.randomUUID();
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Lo que respondió una puerta: su fila, o el código con que rechazó. */
interface Fila {
  v: number;
  n: string;
  id: string;
  version: number;
  nombre: string;
}
interface Respuesta {
  v?: Fila;
  e?: string;
}
interface Negocio {
  id: string;
  a: string;
  b: string;
}

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  app = postgres(`postgres://prueba_servidor:prueba@${b.base}`, {
    prepare: false,
    max: 40,
    onnotice: () => {},
  });
  await b.dueno.unsafe(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'prueba'),
      ('XA', 'laboral.edad_minima_para_postular', '2000-01-01', 'entero', '18', null, 'prueba'),
      ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', null, 'prueba') on conflict do nothing;
    insert into tesoreria.medio_de_fabrica
      (pais_codigo, plan_codigo, nombre, vigente_desde, orden, destino, esta_siempre, permite_vuelto, moneda_codigo, moneda_decimales)
      values ('XA','gratis','Efectivo','2000-01-01',1,'caja',true,true,'XAA',2),
             ('XA','gratis','Yape','2000-01-01',2,'cuenta',false,false,'XAA',2),
             ('XA','gratis','Plin','2000-01-01',3,'cuenta',false,false,'XAA',2);
    insert into configuracion.modulo (codigo, clave_de_texto, permite_apagarse) values ('prueba_otro','x',true);
    insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, esta_encendido)
      values ('gratis','prueba_otro','2026-01-01',true);
    -- Una puerta que cobra, como las que traerán vender y los gastos.
    create function tesoreria.cobro_de_prueba(p_id uuid) returns table (nombre text, destino text)
      language sql security definer set search_path = pg_catalog, pg_temp as 'select * from tesoreria.marcar_medio_usado(p_id)';
    select nucleo.preparar_puerta('tesoreria.cobro_de_prueba(uuid)');
    grant execute on function tesoreria.cobro_de_prueba(uuid) to coddvisor_app;`);
});
afterAll(async () => {
  await app?.end({ timeout: 5 });
  await b?.dueno.end({ timeout: 5 });
  await b?.contenedor.stop();
});

async function cuenta() {
  const id = uuid(),
    correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** Una transacción abierta en su propia conexión, con el negocio abierto como lo abre el servidor. */
class Sesion {
  pid = 0;
  readonly c: postgres.ReservedSql;
  private constructor(c: postgres.ReservedSql) {
    this.c = c;
  }
  static async abrir(
    negocio: string | null,
    quien: string,
    espera: string = ESPERA_POR_UN_CANDADO,
  ) {
    const c = await app.reserve();
    const s = new Sesion(c);
    await c.unsafe("begin");
    await c.unsafe("set local role coddvisor_app");
    await c.unsafe(`set local lock_timeout = '${espera}'`);
    s.pid = (await c.unsafe("select pg_backend_pid() as p"))[0]?.p;
    if (negocio === null)
      await c.unsafe("select portero.abrir_persona($1, $2)", [entorno.PORTERO_LLAVE, quien]);
    else {
      const [r] = await c.unsafe("select portero.abrir_negocio($1, $2, $3) as ok", [
        entorno.PORTERO_LLAVE,
        quien,
        negocio,
      ]);
      if (!r?.ok) throw new Error("el portero no abrió");
    }
    return s;
  }
  /** Corre y devuelve { v } o { e } con el código: nunca rechaza. */
  async q(sql: string, p: unknown[] = []): Promise<Respuesta> {
    try {
      return { v: (await this.c.unsafe<Fila[]>(sql, p as never[]))[0] as Fila };
    } catch (e) {
      return { e: (e as { code?: string }).code ?? String(e) };
    }
  }
  async fin(como: "commit" | "rollback" = "commit") {
    await this.c.unsafe(como);
    this.c.release();
  }
}

/** Espera a que esa sesión esté trabada por otra. */
async function trabada(s: Sesion) {
  for (let i = 0; i < 800; i++) {
    const [f] = await b.dueno.unsafe("select cardinality(pg_blocking_pids($1)) as n", [s.pid]);
    if (f?.n > 0) return;
    await dormir(10);
  }
  throw new Error("no llegó a esperar");
}

/** El segundo corre mientras el primero, ya hecho, no confirmó; espera y sigue. */
async function enFila(
  g: [string | null, string],
  h: [string | null, string],
  sql1: string,
  p1: unknown[],
  sql2: string,
  p2: unknown[],
  fin: "commit" | "rollback" = "commit",
) {
  const s1 = await Sesion.abrir(...g),
    s2 = await Sesion.abrir(...h);
  const r1 = await s1.q(sql1, p1);
  const en2 = s2.q(sql2, p2);
  await trabada(s2);
  await s1.fin(fin);
  const r2 = await en2;
  await s2.fin();
  return [r1, r2] as const;
}

async function unaVez(n: Negocio, sql: string, p: unknown[] = []) {
  const s = await Sesion.abrir(n.id, n.a);
  const r = await s.q(sql, p);
  await s.fin();
  return r;
}

async function negocio(sembrar = true): Promise<Negocio> {
  const a = await cuenta(),
    otra = await cuenta();
  const s = await Sesion.abrir(null, a);
  const r = await s.q(
    "select identidad.abrir_negocio($1, 'N', $2, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
    // Un RUC, un negocio (R10): cada negocio de prueba con su propio identificador.
    [uuid(), `ruc-${uuid()}`],
  );
  await s.fin();
  if (r.e) throw new Error(`abrir_negocio: ${r.e}`);
  const m = uuid(),
    id = r.v?.n as string;
  await b.dueno.unsafe(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [id, m, otra],
  );
  await b.dueno.unsafe(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
    [id, m],
  );
  const n = { id, a, b: otra };
  if (sembrar) {
    for (const q of [SEMBRAR_MEDIOS, SEMBRAR_MODULOS]) {
      const x = await unaVez(n, q);
      if (x.e) throw new Error(x.e);
    }
  }
  return n;
}
const SEMBRAR_MEDIOS = "select tesoreria.sembrar_medios() as v";
const SEMBRAR_MODULOS = "select configuracion.sembrar_modulos()";
const AGREGAR = "select * from tesoreria.agregar_medio($1, $2, $3, 'cuenta')";
const ELIMINAR = "select tesoreria.eliminar_medio($1, $2, $3) as v";
const RENOMBRAR = "select tesoreria.renombrar_medio($1, $2, $3, $4) as v";
const APAGAR = "select tesoreria.apagar_medio($1, $2, $3) as v";
const ORDENAR = "select tesoreria.ordenar_medios($1, $2, $3::uuid[]) as v";
const USAR = "select * from tesoreria.cobro_de_prueba($1)";
const ENCENDER = "select identidad.encender_modulo($1, $2, $3, $4) as v";
const medios = (n: Negocio) =>
  b.dueno.unsafe("select * from tesoreria.medio_de_cobro where tenant_id = $1 order by orden", [
    n.id,
  ]);
const id = async (n: Negocio, nombre: string) =>
  (await medios(n)).find((m) => m.nombre === nombre)?.id as string;
const version = async (n: Negocio) =>
  (
    await b.dueno.unsafe("select version from tesoreria.version_de_medios where tenant_id = $1", [
      n.id,
    ])
  )[0]?.version as number;
const cuantos = async (sql: string, p: unknown[]) =>
  (await b.dueno.unsafe(`select count(*)::int as n from ${sql}`, p as never[]))[0]?.n as number;

it("RF-CAJ-01: los medios de fábrica del Perú se siembran con el conector de verdad, y otra vez sin repetirse", async () => {
  for (let i = 0; i < 2; i++) await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const filas = await b.dueno<{ nombre: string; destino: string }[]>`
    select nombre, destino from tesoreria.medio_de_fabrica where pais_codigo = 'PE' order by orden`;
  expect(filas.map((f) => [f.nombre, f.destino])).toEqual([
    ["Efectivo", "caja"],
    ["Yape", "cuenta"],
    ["Plin", "cuenta"],
  ]);
});

describe("los medios de cobro", () => {
  it("RF-CAJ-01: dos dueños con la misma versión: uno gana y el otro recibe CV057", async () => {
    const n = await negocio(),
      v = await version(n),
      y = await id(n, "Yape"),
      p = await id(n, "Plin");
    const [r1, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.b],
      RENOMBRAR,
      [uuid(), v, y, "Yape 1"],
      RENOMBRAR,
      [uuid(), v, p, "Plin 2"],
    );
    expect(r1.v?.v).toBe(v + 1);
    expect(r2.e).toBe("CV057");
    expect((await medios(n)).map((m) => m.nombre)).toEqual(["Efectivo", "Yape 1", "Plin"]);
  });

  it("RF-CAJ-01: el mismo op_id a la vez: un solo cambio y la misma respuesta", async () => {
    const n = await negocio(),
      v = await version(n),
      op = uuid();
    const [r1, r2] = await enFila([n.id, n.a], [n.id, n.a], AGREGAR, [op, v, "Vales"], AGREGAR, [
      op,
      v,
      "Vales",
    ]);
    expect(r1.e).toBeUndefined();
    expect(r2).toEqual(r1);
    expect((await medios(n)).length).toBe(4);
    expect(await version(n)).toBe(v + 1);
    expect(await cuantos("tesoreria.operacion where tenant_id = $1", [n.id])).toBe(1);
  });

  it("RF-CAJ-01: el mismo op_id y el primero se deshace: el segundo lo hace", async () => {
    const n = await negocio(),
      v = await version(n),
      op = uuid();
    const [, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.a],
      AGREGAR,
      [op, v, "Vales"],
      AGREGAR,
      [op, v, "Vales"],
      "rollback",
    );
    expect(r2.v?.version).toBe(v + 1);
    expect((await medios(n)).length).toBe(4);
  });

  for (const fin of ["commit", "rollback"] as const)
    it(`RF-CAJ-01: sembrar medios dos veces a la vez, el primero hace ${fin}: sin repetidos`, async () => {
      const n = await negocio(false);
      const [r1, r2] = await enFila(
        [n.id, n.a],
        [n.id, n.b],
        SEMBRAR_MEDIOS,
        [],
        SEMBRAR_MEDIOS,
        [],
        fin,
      );
      expect(r2.v?.v).toBe(r1.v?.v);
      expect((await medios(n)).length).toBe(3);
      expect(await cuantos("tesoreria.cambio_de_medios where tenant_id = $1", [n.id])).toBe(3);
    });

  it("RF-CAJ-01: usar primero y eliminar a la vez: CV123; eliminar primero y usar a la vez: CV043", async () => {
    const n = await negocio(),
      v = await version(n),
      y = await id(n, "Yape"),
      p = await id(n, "Plin");
    const [, r2] = await enFila([n.id, n.b], [n.id, n.a], USAR, [y], ELIMINAR, [uuid(), v, y]);
    expect(r2.e).toBe("CV123");
    const [e1, e2] = await enFila([n.id, n.a], [n.id, n.b], ELIMINAR, [uuid(), v, p], USAR, [p]);
    expect(e1.v?.v).toBe(v + 1);
    expect(e2.e).toBe("CV043");
  });

  it("RF-CAJ-01: usar y eliminar sin forzar el orden, 60 veces: nunca uno usado queda eliminado", async () => {
    const n = await negocio();
    const cuenta: Record<string, number> = {};
    for (let i = 0; i < 60; i++) {
      const a = await unaVez(n, AGREGAR, [uuid(), await version(n), `Medio ${i}`]);
      const s1 = await Sesion.abrir(n.id, n.a),
        s2 = await Sesion.abrir(n.id, n.b);
      const [r1, r2] = await Promise.all([
        s1.q(ELIMINAR, [uuid(), a.v?.version, a.v?.id]).then(async (r) => {
          await s1.fin();
          return r;
        }),
        dormir(i % 6)
          .then(() => s2.q(USAR, [a.v?.id]))
          .then(async (r) => {
            await s2.fin();
            return r;
          }),
      ]);
      const k = `eliminar ${r1.e ?? "ok"}, usar ${r2.e ?? "ok"}`;
      cuenta[k] = (cuenta[k] ?? 0) + 1;
    }
    expect(
      Object.keys(cuenta).every((k) =>
        ["eliminar ok, usar CV043", "eliminar CV123, usar ok"].includes(k),
      ),
    ).toBe(true);
    expect(
      await cuantos(
        "tesoreria.medio_de_cobro m where tenant_id = $1 and estado = 'eliminado' and exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = m.tenant_id and u.medio_id = m.id)",
        [n.id],
      ),
    ).toBe(0);
  });

  it("RF-CAJ-01: agregar «Vales» y «vales» a la vez: CV057, y al reintentar con la versión nueva, CV121", async () => {
    const n = await negocio(),
      v = await version(n);
    const [r1, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.b],
      AGREGAR,
      [uuid(), v, "Vales"],
      AGREGAR,
      [uuid(), v, "vales"],
    );
    expect(r1.e).toBeUndefined();
    expect(r2.e).toBe("CV057");
    expect((await unaVez(n, AGREGAR, [uuid(), v + 1, "vales"])).e).toBe("CV121");
  });

  it("RF-CAJ-01: con el medio ya usado, dos ventas abiertas a la vez no se esperan", async () => {
    const n = await negocio(),
      y = await id(n, "Yape");
    await unaVez(n, USAR, [y]);
    const ss = await Promise.all(
      Array.from({ length: 10 }, () => Sesion.abrir(n.id, n.a, "200ms")),
    );
    for (const s of ss) expect((await s.q(USAR, [y])).e).toBeUndefined();
    for (const s of ss) await s.fin();
  });

  it("RF-CAJ-01: diez ventas que estrenan el mismo medio a la vez no se esperan", async () => {
    const n = await negocio(),
      y = await id(n, "Yape");
    const ss = await Promise.all(
      Array.from({ length: 10 }, () => Sesion.abrir(n.id, n.a, "200ms")),
    );
    // Ninguna confirmó todavía cuando las demás marcan el medio.
    for (const s of ss) expect((await s.q(USAR, [y])).e).toBeUndefined();
    for (const s of ss) await s.fin();
    expect((await unaVez(n, ELIMINAR, [uuid(), await version(n), y])).e).toBe("CV123");
  });

  it("RF-CAJ-01: dos ventas con pago mixto, en orden cruzado, no se esperan ni se abrazan", async () => {
    const n = await negocio(),
      y = await id(n, "Yape"),
      p = await id(n, "Plin");
    const s1 = await Sesion.abrir(n.id, n.a, "200ms"),
      s2 = await Sesion.abrir(n.id, n.b, "200ms");
    for (const [s, m] of [
      [s1, y],
      [s2, p],
      [s1, p],
      [s2, y],
    ] as const)
      expect((await s.q(USAR, [m])).e).toBeUndefined();
    await s1.fin();
    await s2.fin();
  });

  it("RF-CAJ-01: con una venta abierta que estrena dos medios, el dueño ordena, renombra y apaga sin esperar", async () => {
    const n = await negocio(),
      v = await version(n),
      y = await id(n, "Yape"),
      p = await id(n, "Plin"),
      e = await id(n, "Efectivo");
    const venta = await Sesion.abrir(n.id, n.b, "200ms"),
      dueno = await Sesion.abrir(n.id, n.a, "200ms");
    expect((await venta.q(USAR, [y])).e).toBeUndefined();
    expect((await dueno.q(ORDENAR, [uuid(), v, [p, e, y]])).v?.v).toBe(v + 1);
    expect((await dueno.q(RENOMBRAR, [uuid(), v + 1, y, "Yape 1"])).v?.v).toBe(v + 2);
    expect((await dueno.q(APAGAR, [uuid(), v + 2, p])).v?.v).toBe(v + 3);
    expect((await venta.q(USAR, [p])).e).toBeUndefined();
    await venta.fin();
    await dueno.fin();
    expect((await medios(n)).map((m) => m.nombre)).toEqual(["Plin", "Efectivo", "Yape 1"]);
  });

  it("RF-NEG-05: un dueño suspendido mientras su cambio espera a otro ya no cambia los medios", async () => {
    const n = await negocio(),
      v = await version(n),
      y = await id(n, "Yape");
    const primero = await Sesion.abrir(n.id, n.a),
      dueno = await Sesion.abrir(n.id, n.b);
    await primero.q(RENOMBRAR, [uuid(), v, y, "Yape 1"]);
    // Pide sobre la versión que dejará el primero: solo el permiso lo frena.
    const cambio = dueno.q(RENOMBRAR, [uuid(), v + 1, y, "Cambiado"]);
    await trabada(dueno);
    await b.dueno.unsafe(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [n.id, n.b],
    );
    await primero.fin();
    const r = await cambio;
    await dueno.fin("rollback");
    expect(r.e).toBe("CV090");
    expect((await medios(n)).map((m) => m.nombre)).toContain("Yape 1");
  });
});

describe("los módulos", () => {
  const tramos = (n: Negocio) =>
    b.dueno.unsafe(
      "select modulo_codigo, numero, esta_encendido, vigente_hasta is null as abierto from configuracion.modulo_del_negocio where tenant_id = $1 order by 1, 2",
      [n.id],
    );

  for (const fin of ["commit", "rollback"] as const)
    it(`RF-REG-03: sembrar módulos dos veces a la vez, el primero hace ${fin}: sin repetidos`, async () => {
      const n = await negocio(false);
      const [, r2] = await enFila(
        [n.id, n.a],
        [n.id, n.b],
        SEMBRAR_MODULOS,
        [],
        SEMBRAR_MODULOS,
        [],
        fin,
      );
      expect(r2.e).toBeUndefined();
      expect((await tramos(n)).map((t) => `${t.modulo_codigo} ${t.numero}`)).toEqual([
        "prueba_otro 1",
        "tesoreria 1",
      ]);
    });

  it("RF-CAJ-01 y RF-REG-03: entrar a un negocio ya sembrado no espera a quien cambia sus medios o sus módulos", async () => {
    const g = await negocio();
    const cambia = await Sesion.abrir(g.id, g.a);
    expect(
      (await cambia.q("select identidad.encender_modulo($1, 'tesoreria', false, 1) as v", [uuid()]))
        .e,
    ).toBeUndefined();
    expect(
      (await cambia.q("select * from tesoreria.agregar_medio($1, 1, 'Vales', 'caja')", [uuid()])).e,
    ).toBeUndefined();
    // Con el cambio sin confirmar, entrar no llega a esperar ni 50 ms.
    const entra = await Sesion.abrir(g.id, g.b, "50ms");
    expect((await entra.q(SEMBRAR_MODULOS)).e).toBeUndefined();
    expect((await entra.q(SEMBRAR_MEDIOS)).v?.v).toBe(1);
    await entra.fin();
    await cambia.fin();
  });

  it("RF-REG-03: apagar y encender el mismo módulo a la vez: uno gana y el otro recibe CV057", async () => {
    const n = await negocio();
    const [r1, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.b],
      ENCENDER,
      [uuid(), "tesoreria", false, 1],
      ENCENDER,
      [uuid(), "tesoreria", true, 1],
    );
    expect(r1.v?.v).toBe(2);
    expect(r2.e).toBe("CV057");
    expect(
      (await tramos(n)).filter((t) => t.modulo_codigo === "tesoreria" && t.abierto).length,
    ).toBe(1);
  });

  it("RF-REG-03: el mismo op_id a la vez: un solo tramo nuevo y la misma respuesta", async () => {
    const n = await negocio(),
      op = uuid(),
      p = [op, "tesoreria", false, 1];
    const [r1, r2] = await enFila([n.id, n.a], [n.id, n.a], ENCENDER, p, ENCENDER, p);
    expect(r1.v?.v).toBe(2);
    expect(r2).toEqual(r1);
    expect((await tramos(n)).length).toBe(3);
  });

  it("RF-REG-03: apagar un módulo a la vez que se siembran: la decisión del dueño queda y no hay repetidos", async () => {
    const n = await negocio(false);
    const [r1, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.b],
      ENCENDER,
      [uuid(), "tesoreria", false, 0],
      SEMBRAR_MODULOS,
      [],
    );
    expect(r1.v?.v).toBe(2);
    expect(r2.e).toBeUndefined();
    expect(
      (await tramos(n)).filter((t) => t.abierto).map((t) => [t.modulo_codigo, t.esta_encendido]),
    ).toEqual([
      ["prueba_otro", true],
      ["tesoreria", false],
    ]);
  });

  it("RF-REG-03: dos módulos distintos a la vez: los dos quedan", async () => {
    const n = await negocio();
    const [r1, r2] = await enFila(
      [n.id, n.a],
      [n.id, n.b],
      ENCENDER,
      [uuid(), "tesoreria", false, 1],
      ENCENDER,
      [uuid(), "prueba_otro", false, 1],
    );
    expect([r1.v?.v, r2.v?.v]).toEqual([2, 2]);
  });

  it("RF-NEG-05: un dueño suspendido mientras su cambio espera recibe CV090", async () => {
    const n = await negocio();
    const s1 = await Sesion.abrir(n.id, n.a),
      s2 = await Sesion.abrir(n.id, n.b);
    await s1.q(ENCENDER, [uuid(), "prueba_otro", false, 1]);
    const c = s2.q(ENCENDER, [uuid(), "tesoreria", false, 1]);
    await trabada(s2);
    await b.dueno.unsafe(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [n.id, n.b],
    );
    await s1.fin();
    const r = await c;
    await s2.fin("rollback");
    expect(r.e).toBe("CV090");
  });

  it("RF-REG-03: sin forzar el orden, 8 conexiones cambian medios, módulos y siembran: nadie se abraza", async () => {
    const n = await negocio();
    const cuenta: Record<string, number> = {};
    await Promise.all(
      Array.from({ length: 8 }, async (_, i) => {
        for (let k = 0; k < 15; k++) {
          const s = await Sesion.abrir(n.id, i % 2 ? n.a : n.b);
          const t = (i + k) % 4;
          const r =
            t === 0
              ? await s.q(ENCENDER, [
                  uuid(),
                  k % 2 ? "tesoreria" : "prueba_otro",
                  k % 3 === 0,
                  1 + (k % 4),
                ])
              : t === 1
                ? await s.q(AGREGAR, [uuid(), await version(n), `M ${i} ${k}`])
                : t === 2
                  ? await s.q(SEMBRAR_MEDIOS)
                  : await s.q(SEMBRAR_MODULOS);
          await s.fin(r.e ? "rollback" : "commit");
          cuenta[r.e ?? "ok"] = (cuenta[r.e ?? "ok"] ?? 0) + 1;
        }
      }),
    );
    expect(Object.keys(cuenta).every((c) => ["ok", "CV057"].includes(c))).toBe(true);
    const ts = await tramos(n);
    for (const m of ["tesoreria", "prueba_otro"])
      expect(ts.filter((t) => t.modulo_codigo === m && t.abierto).length).toBe(1);
  });
});
