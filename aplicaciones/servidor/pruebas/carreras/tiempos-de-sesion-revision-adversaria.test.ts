// Revisión adversaria de «Entrar con Google» (RF-NEG-13, RF-NEG-01): lo que se
// cruza con los disparadores diferidos que acortan las sesiones, en la imagen
// de Supabase (PostgreSQL 17, la de la base real), con los roles de la
// aplicación y de Better Auth. Quedan las que se corrigieron:
//
// - Si un negocio pierde el sistema mientras su dueña suspende a alguien, el
//   disparador diferido vuelve a firmar el negocio al final y la base frena
//   con CV148: la ruta lo responde 404, como lo ajeno, y nunca 500. La lista
//   de negocios lo salta.
// - Anotar un uso mira el acceso de los negocios con la hora del reloj, no con
//   la de su transacción: un uso que empezó antes de que el equipo diera o
//   quitara el sistema no alarga la sesión con los tiempos de antes.
//
// Las carreras se fuerzan deteniendo la transacción del pedido entre dos de
// sus sentencias, como la red, o con una migración que traba una tabla: no
// depende de la suerte. Las esperas en círculo entre dos cambios que acortan
// (40P01, que las rutas responden 503) y el acceso que empieza más tarde
// quedan anotados en la solicitud, sin corregir.
import { createHash } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
/** Lo que espera un pedido del servidor por un candado (ESPERA_POR_UN_CANDADO). */
const ESPERA = "3s";

let b: BaseDeSupabase;
let uno: postgres.Sql;
let dos: postgres.Sql;
let auth: postgres.Sql;

/** Una conexión con su nombre, para ver en pg_stat_activity si espera un candado. */
async function conexion(usuario: string, nombre: string): Promise<postgres.Sql> {
  const sql = postgres(`postgres://${usuario}:prueba@${b.base}`, {
    prepare: false,
    onnotice: () => {},
    connection: { application_name: nombre },
  });
  await sql`select 1`;
  return sql;
}

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  await b.dueno.unsafe("select portero.poner_llave_de($1, 'sistema')", [
    resumen(LLAVE_DEL_SISTEMA),
  ]);
  uno = await conexion("prueba_servidor", "carrera_uno");
  dos = await conexion("prueba_servidor", "carrera_dos");
  auth = await conexion("prueba_autenticacion", "carrera_auth");
}, 300_000);

afterAll(async () => {
  await uno?.end();
  await dos?.end();
  await auth?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Dos cuentas nuevas, la primera menor que la segunda: el orden en que se traban. */
async function dosCuentas(): Promise<[string, string]> {
  const ids = [crypto.randomUUID(), crypto.randomUUID()].sort() as [string, string];
  for (const id of ids) {
    const correo = `persona-${id}@example.com`;
    await b.dueno.unsafe(
      "insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), $1, now() - interval '1 minute')",
      [correo],
    );
    await b.dueno.unsafe(
      "insert into control.cuenta (id, nombre, correo, correo_verificado) values ($1, 'Persona de prueba', $2, true)",
      [id, correo],
    );
  }
  return ids;
}

/** Un negocio con esa gente y sus roles; con el sistema, salvo que se diga. Devuelve el negocio y sus membresías. */
async function negocio(
  gente: readonly (readonly [cuenta: string, rol: string])[],
  { conSistema = true } = {},
): Promise<{ id: string; membresias: Map<string, string> }> {
  const id = crypto.randomUUID();
  const membresias = new Map<string, string>();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [id]);
    for (const [i, [cuenta, rol]] of gente.entries()) {
      const m = crypto.randomUUID();
      membresias.set(cuenta, m);
      await t.unsafe(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion) values ($1, $2, $3, $4, 'activa')",
        [id, m, cuenta, i === 0],
      );
      await t.unsafe(
        "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
        [id, m, rol],
      );
    }
    if (conSistema)
      await t.unsafe(
        "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
        [id],
      );
  });
  return { id, membresias };
}

/** Entrar: Better Auth crea la sesión del sistema. */
async function entrar(cuenta: string): Promise<string> {
  const id = crypto.randomUUID();
  await auth.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '31 days', 'sistema')",
    [id, cuenta, resumen(id)],
  );
  return id;
}

/**
 * Espera a que la conexión con ese nombre quede esperando un candado. Si su
 * transacción termina antes (bien o con un error), lo dice: la carrera no se armó.
 */
async function esperaUnCandado(nombre: string, p: Promise<unknown>): Promise<void> {
  let fin: { error: unknown } | null = null;
  p.then(
    () => {
      fin = { error: null };
    },
    (e: unknown) => {
      fin = { error: e };
    },
  );
  for (let i = 0; i < 400; i++) {
    if (fin)
      throw new Error(
        `${nombre} terminó antes de esperar: ${String((fin as { error: unknown }).error)}`,
      );
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where application_name = ${nombre} and wait_event_type = 'Lock'`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${nombre} no quedó esperando un candado`);
}

/** Espera a que la conexión con ese nombre quede con su transacción abierta y quieta. */
async function quieta(nombre: string, p: Promise<unknown>): Promise<void> {
  let termino = false;
  p.then(
    () => {
      termino = true;
    },
    () => {
      termino = true;
    },
  );
  for (let i = 0; i < 400; i++) {
    if (termino) throw new Error(`${nombre} terminó antes de quedar quieta`);
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where application_name = ${nombre} and state = 'idle in transaction'`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${nombre} no quedó con su transacción abierta`);
}

/** El código de error de una promesa que falló, o null si terminó bien. */
async function codigoDe(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return String((e as { code?: unknown }).code ?? e);
  }
}

describe("RF-NEG-01: el negocio pierde el sistema a mitad de un cambio de integrantes", () => {
  it("RF-NEG-01: suspender a alguien mientras el equipo le quita el sistema al negocio termina bien o con lo que la ruta responde 404, nunca con un error que ninguna ruta conoce", async () => {
    const [duena, otra] = await dosCuentas();
    const n = await negocio([
      [duena, "dueno"],
      [otra, "vendedor"],
    ]);
    await entrar(otra);
    const [m] = await b.dueno<{ version: number }[]>`
      select version from identidad.membresia where tenant_id = ${n.id} and cuenta_id = ${otra}`;

    let seguir: () => void = () => {};
    const sigue = new Promise<void>((r) => {
      seguir = r;
    });
    // La ruta de suspender: el portero abre el negocio (todavía tiene el
    // sistema) y la puerta suspende; el commit llega después.
    const suspendiendo = uno.begin(async (t) => {
      await t.unsafe("set local application_name = 'carrera_uno'");
      await t.unsafe(`set local lock_timeout = '${ESPERA}'`);
      await t.unsafe("select portero.abrir_negocio($1, $2, $3)", [LLAVE_DEL_SISTEMA, duena, n.id]);
      await t.unsafe("select identidad.cambiar_situacion($1, null, $2, $3, 'suspendida')", [
        crypto.randomUUID(),
        n.membresias.get(otra) ?? "",
        m?.version ?? 0,
      ]);
      await sigue;
    });
    const suspender = codigoDe(suspendiendo);
    try {
      await quieta("carrera_uno", suspendiendo);
      // El equipo le quita el sistema al negocio, y termina.
      await b.dueno.unsafe(
        "update control.sistema_del_negocio set estado = 'inactivo' where negocio_id = $1",
        [n.id],
      );
    } finally {
      seguir();
    }

    // CV090 y CV148 las rutas los responden 404, como lo ajeno
    // (falloDeIdentidad, modulos/identidad/pruebas/fallos-de-identidad.test.ts).
    expect([null, "CV090", "CV148"]).toContain(await suspender);
  }, 60_000);
});

describe("RF-NEG-01: la lista de negocios mientras uno pierde el sistema", () => {
  it("RF-NEG-01: pedir la lista de negocios mientras el equipo le quita el sistema a uno de ellos la responde sin ese negocio, nunca con un error que ninguna ruta conoce", async () => {
    // c trabaja en dos negocios con el sistema; la lista los recorre en orden.
    // Una migración que traba nucleo.tenant un momento detiene la lista en el
    // primero (ya lo firmó): mientras, el equipo le quita el sistema al segundo.
    const [d, c] = await dosCuentas();
    const n1 = await negocio([
      [d, "dueno"],
      [c, "vendedor"],
    ]);
    const n2 = await negocio([
      [d, "dueno"],
      [c, "vendedor"],
    ]);
    // La lista los recorre en orden de negocio: el que se queda sin sistema, segundo.
    const segundo = n1.id < n2.id ? n2 : n1;

    const migracion = await b.dueno.reserve();
    await migracion`begin`;
    await migracion`lock table nucleo.tenant in access exclusive mode`;
    let lista: Promise<unknown> = Promise.resolve();
    try {
      lista = uno.begin(async (t) => {
        await t.unsafe("set local application_name = 'carrera_lista'");
        await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, c]);
        return t.unsafe("select negocio_id from identidad.negocios_de_la_cuenta()");
      });
      lista.catch(() => {});
      await esperaUnCandado("carrera_lista", lista);
      await b.dueno.unsafe(
        "update control.sistema_del_negocio set estado = 'inactivo' where negocio_id = $1",
        [segundo.id],
      );
    } finally {
      await migracion`commit`;
      migracion.release();
    }
    // El negocio que perdió el sistema se salta: la lista responde sin él.
    expect(await codigoDe(lista)).toBeNull();
  }, 60_000);
});

describe("RF-NEG-13: un uso que empezó antes de que el negocio reciba o pierda el sistema", () => {
  /** El pedido de uso: abre la persona y se detiene hasta que la prueba lo suelte, como la red; después anota. */
  function usoDetenido(c: string, sesion: string) {
    let seguir: () => void = () => {};
    const sigue = new Promise<void>((r) => {
      seguir = r;
    });
    const p = uno.begin(async (t) => {
      await t.unsafe("set local application_name = 'carrera_uso'");
      await t.unsafe(`set local lock_timeout = '${ESPERA}'`);
      await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, c]);
      await sigue;
      await t.unsafe("select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]);
    });
    return { p, seguir };
  }

  /** Un uso más tarde, en su propia transacción. */
  const otroUso = (c: string, sesion: string) =>
    dos.begin(async (t) => {
      await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, c]);
      await t.unsafe("select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]);
    });

  /** En cuántos segundos vence la sesión. */
  async function venceEn(sesion: string): Promise<number> {
    const [f] = await b.dueno<{ s: number }[]>`
      select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = ${sesion}`;
    return f?.s as number;
  }

  it("RF-NEG-13: el negocio donde es dueña recibe el sistema mientras llega un uso: su sesión queda con los tiempos de dueña (12 horas), no con los de vendedora", async () => {
    // v es vendedora en N1 (con el sistema: 7 días sin uso) y dueña en N2,
    // que todavía no tiene el sistema. El equipo se lo da: desde ese momento
    // su sesión aguanta lo más corto, 12 horas.
    const [d, v] = await dosCuentas();
    await negocio([
      [d, "dueno"],
      [v, "vendedor"],
    ]);
    const n2 = await negocio([[v, "dueno"]], { conSistema: false });
    const sesion = await entrar(v);

    const uso = usoDetenido(v, sesion);
    try {
      await quieta("carrera_uso", uso.p);
      await b.dueno.unsafe(
        "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now())",
        [n2.id],
      );
      // El disparador del equipo ya la acortó.
      expect(await venceEn(sesion)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
    } finally {
      uso.seguir();
    }
    await uso.p;
    const despuesDelUso = await venceEn(sesion);
    await otroUso(v, sesion);
    expect({ despuesDelUso, despuesDeOtroUso: await venceEn(sesion) }).toEqual({
      despuesDelUso: expect.toSatisfy((s: number) => s <= 12 * 60 * 60 + 5),
      despuesDeOtroUso: expect.toSatisfy((s: number) => s <= 12 * 60 * 60 + 5),
    });
  }, 60_000);

  it("RF-NEG-13: su único negocio pierde el sistema mientras llega un uso: su sesión queda con lo más corto del catálogo, no con sus 7 días", async () => {
    const [d, v] = await dosCuentas();
    const n = await negocio([
      [d, "dueno"],
      [v, "vendedor"],
    ]);
    const sesion = await entrar(v);

    const uso = usoDetenido(v, sesion);
    try {
      await quieta("carrera_uso", uso.p);
      // Como lo cierran las pruebas del cambio: el período termina ahora.
      await b.dueno.unsafe(
        "update control.sistema_del_negocio set vigente_hasta = now() where negocio_id = $1 and vigente_hasta is null",
        [n.id],
      );
      expect(await venceEn(sesion)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
    } finally {
      uso.seguir();
    }
    await uso.p;
    expect(await venceEn(sesion)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
  }, 60_000);
});
