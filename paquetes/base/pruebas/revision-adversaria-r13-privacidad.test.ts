// Revisión adversaria de R13 (solicitud 1): pruebas que fallan si hay fuga.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario, cuentaDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let lucia: Equipo;
let g: Negocio;

async function vaciarLoVencido(): Promise<void> {
  let cursor: string | null = null;
  for (let i = 0; i < 20; i++) {
    await db.exec("begin");
    await db.exec("set local role coddvisor_trabajos");
    const v = (
      await db.query<{ r: Record<string, number | string | null> }>(
        "select empleo.trabajo_anonimizar_vencidos(500, $1) as r",
        [cursor],
      )
    ).rows[0]?.r as Record<string, number | string | null>;
    await db.exec("commit");
    cursor = (v.cursor as string | null) ?? null;
    if (Object.entries(v).every(([k, n]) => k === "cursor" || n === 0) && !cursor) return;
  }
}

async function delEquipo(roles: string[]): Promise<Equipo> {
  const cuenta = await cuentaDePrueba(db);
  const sesion = crypto.randomUUID();
  for (const rol of roles) {
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', 'talento', 'piso')",
      [cuenta, rol],
    );
  }
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  return { cuenta, sesion };
}

async function puedeLaCola(t: Equipo): Promise<boolean | string> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    await comoSuperusuario(db);
    return (await codigoDeError(db, "select empleo.revisar_equipo()")) ?? true;
  } finally {
    await db.exec("rollback");
  }
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  lucia = await equipo(db);
  g = await negocioNuevo(db);
  await avisoVisible(db, g, lucia);
});

afterAll(async () => {
  await db?.close();
});

describe("RF-TAL-25: fugas R13", () => {
  it("RF-TAL-25 (F1): un rol del equipo puesto en «eliminado» deja de ver la cola", async () => {
    const t = await delEquipo(["revisor"]);
    await db.query(
      "update control.rol_del_equipo set estado = 'eliminado' where codigo = 'revisor'",
    );
    try {
      assert.equal(await puedeLaCola(t), "CV052", "un rol eliminado sigue viendo la cola");
    } finally {
      await db.query(
        "update control.rol_del_equipo set estado = 'activo' where codigo = 'revisor'",
      );
    }
  });

  it("RF-TAL-25 (F3): pasados los años de la política, la cuenta del equipo no queda en ninguna columna", async () => {
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), null, 'talento.anios_con_nombre_en_lo_anotado', current_date, 0, 'prueba')",
    );
    await vaciarLoVencido();
    const columnas = await db.query<{ s: string; t: string; c: string }>(
      `select c.table_schema as s, c.table_name as t, c.column_name as c
         from information_schema.columns c
         join information_schema.tables x on x.table_schema = c.table_schema and x.table_name = c.table_name and x.table_type = 'BASE TABLE'
        where c.data_type = 'uuid' and c.table_schema in ('empleo', 'control', 'nucleo', 'identidad')`,
    );
    // Lo que es la cuenta misma (identidad, sesión, app de códigos, equipo). Los sellos del
    // negocio no se excluyen: resolver firma sin cuenta lo que escribe ahí.
    const sabido = new Set<string>();
    const propias = new Set([
      "control.cuenta",
      "control.equipo_coddvisor",
      "control.sesion",
      "control.segundo_paso",
      "control.segundo_paso_dado",
    ]);
    const hallado: string[] = [];
    for (const { s, t, c } of columnas.rows) {
      const nombre = `${s}.${t}.${c}`;
      if (sabido.has(nombre) || propias.has(`${s}.${t}`)) continue;
      const r = await db.query<{ n: number }>(
        `select count(*)::int as n from "${s}"."${t}" where "${c}" = $1`,
        [lucia.cuenta],
      );
      if ((r.rows[0]?.n ?? 0) > 0) hallado.push(`${nombre} (${r.rows[0]?.n})`);
    }
    assert.deepEqual(hallado, [], "la cuenta del equipo sigue en estas columnas");
  });
});

describe("RF-TAL-25: la aplicación no ve lo del equipo", () => {
  it("RF-TAL-25: la aplicación no llama equipo_puede ni lee los roles ni lo anotado", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      for (const q of [
        "select identidad.equipo_puede('cola')",
        "select * from control.parte_del_rol_del_equipo",
        "select * from control.rol_del_equipo",
        "select cuenta_id from control.lectura_del_equipo",
        "select empleo.revisar_equipo()",
      ]) {
        assert.isNotNull(await codigoDeError(db, q), q);
      }
    } finally {
      await db.exec("rollback");
    }
  });
});
