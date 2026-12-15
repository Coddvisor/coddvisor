// Hallazgos de la revisión de la base de 20261217090000_roles_y_lo_anotado_del_equipo.sql
// (R13 de Talento). Cada prueba falla hoy: dice lo que la base debería impedir.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let lucia: Equipo;
let g: Negocio;
let aviso: string;
let caso: string;
let anotada: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  lucia = await equipo(db);
  g = await negocioNuevo(db);
  aviso = await avisoVisible(db, g, lucia);
  caso = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    )
  ).rows[0]?.id as string;
  anotada = (
    await db.query<{ id: string }>(
      "select id from control.lectura_del_equipo where revision_id = $1 and puerta = 'decision'",
      [caso],
    )
  ).rows[0]?.id as string;
});

afterAll(async () => {
  await db?.close();
});

async function enRol<T>(rol: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec(`set local role ${rol}`);
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

describe("RF-TAL-25: revisión R13, lo anotado por el equipo", () => {
  it("RF-TAL-25 (H1): lo anotado de hoy no se puede vaciar antes de los años de la política", async () => {
    const error = await enRol("coddvisor_puertas_empleo", () =>
      codigoDeError(db, "update control.lectura_del_equipo set cuenta_id = null where id = $1", [
        anotada,
      ]),
    );
    assert.isNotNull(error, "una puerta de empleo borró hoy quién decidió el caso");
  });

  it("RF-TAL-25 (H2): lo anotado nace diciendo quién", async () => {
    const error = await enRol("coddvisor_puertas_empleo", () =>
      codigoDeError(
        db,
        "insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (gen_random_uuid(), null, 'cola')",
      ),
    );
    assert.isNotNull(error, "se anotó una lectura sin quién");
  });
});

describe("RF-TAL-25: revisión R13, la regla revision_del_equipo_resolucion aflojada", () => {
  it("RF-TAL-25 (H3): un caso no nace aprobado sin quién lo resolvió", async () => {
    const error = await enRol("coddvisor_puertas_empleo", () =>
      codigoDeError(
        db,
        `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, resuelto_en)
         values (gen_random_uuid(), $1, $2, 'primer_aviso', 'aprobada', now())`,
        [g.negocio, aviso],
      ),
    );
    assert.isNotNull(
      error,
      "entró un caso aprobado sin quién (resolver_dice_quien solo mira update)",
    );
  });
});

describe("02 BD-14: revisión R13, permisos (BD-14)", () => {
  it("02 BD-14 (H5): el rol de puertas de identidad recibe solo las columnas que lee de parte_del_rol_del_equipo", async () => {
    const r = await db.query<{ puede: boolean }>(
      "select has_column_privilege('coddvisor_puertas_identidad', 'control.parte_del_rol_del_equipo', 'creado_en', 'select') as puede",
    );
    assert.isFalse(
      r.rows[0]?.puede,
      "identidad.equipo_puede no lee creado_en y el rol lo puede leer",
    );
  });
});

describe("RF-TAL-25: revisión R13, índices de la fase 6", () => {
  for (const [nombre, sql] of [
    [
      "lectura_del_equipo por creado_en",
      `select x.id from control.lectura_del_equipo x
        where x.cuenta_id is not null and x.creado_en < now() - interval '2 years'
        order by x.creado_en limit 500`,
    ],
    [
      "revision_del_equipo por resuelto_en",
      `select x.id from control.revision_del_equipo x
        where x.resuelto_por is not null and x.resuelto_en < now() - interval '2 years'
        order by x.resuelto_en limit 500`,
    ],
  ] as const) {
    it(`RF-TAL-25 (H6): la fase 6 lee ${nombre} con un índice`, async () => {
      const plan = await enRol("coddvisor_puertas_empleo", async () => {
        await db.exec("set local enable_seqscan = off");
        await db.exec("set local enable_bitmapscan = off");
        const r = await db.query<{ "QUERY PLAN": string }>(`explain ${sql}`);
        return r.rows.map((f) => f["QUERY PLAN"]).join("\n");
      });
      assert.notMatch(plan, /Seq Scan|Sort/, plan);
    });
  }
});
