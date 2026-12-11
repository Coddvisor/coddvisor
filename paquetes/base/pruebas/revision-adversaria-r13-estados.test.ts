// Revisión adversaria de R13 (solicitud 1): estados que no deberían existir.
// Cada prueba falla hoy. Corre con PGlite.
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
let aviso: string;
let caso: string;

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
});

afterAll(async () => {
  await db?.close();
});

/** Corre una sentencia como el dueño de las puertas de empleo y devuelve su error o null. */
async function comoPuertas(sql: string, params: unknown[]): Promise<string | null> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_puertas_empleo");
    return await codigoDeError(db, sql, params);
  } finally {
    await db.exec("rollback");
  }
}

describe("RF-TAL-25: R13, estados imposibles", () => {
  it("RF-TAL-25: un caso no nace aprobado sin quién lo resolvió", async () => {
    const e = await comoPuertas(
      "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, resuelto_en) values (gen_random_uuid(), $1, $2, 'reporte', 'aprobada', now())",
      [g.negocio, aviso],
    );
    assert.isNotNull(e, "nació un caso aprobado sin quién");
  });

  it("RF-TAL-25: un caso resuelto hoy no pierde quién antes de los 2 años", async () => {
    const e = await comoPuertas(
      "update control.revision_del_equipo set resuelto_por = null where id = $1",
      [caso],
    );
    assert.isNotNull(e, "el caso resuelto hoy quedó sin quién");
  });

  it("RF-TAL-25: un caso aprobado no pasa a rechazado sin quién", async () => {
    const e = await comoPuertas(
      "update control.revision_del_equipo set situacion = 'rechazada', motivo_codigo = (select codigo from empleo.motivo_del_equipo limit 1), resuelto_por = null where id = $1",
      [caso],
    );
    assert.isNotNull(e, "un caso aprobado se rechazó sin quién");
  });

  it("RF-TAL-25: una decisión no queda anotada sin quién", async () => {
    const e = await comoPuertas(
      "insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta) values (gen_random_uuid(), null, $1, 'decision')",
      [caso],
    );
    assert.isNotNull(e, "se anotó una decisión sin quién");
  });

  it("RF-TAL-25: con dos roles a la vez, quien pasó a solo cifras no ve quién ve el panel", async () => {
    const cuenta = await cuentaDePrueba(db);
    const sesion = crypto.randomUUID();
    // Era administrador; desde hoy es lector, y la fila de antes quedó sin cerrar.
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (gen_random_uuid(), $1, 'administrador', now() - interval '30 days')",
      [cuenta],
    );
    try {
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (gen_random_uuid(), $1, 'lector', now() - interval '1 hour')",
        [cuenta],
      );
    } catch {
      return; // la base rechazó el solape: bien
    }
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
      [sesion, cuenta, resumen(sesion)],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, cuenta, sesion]);
      await comoSuperusuario(db);
      const r = await codigoDeError(db, "select empleo.revisar_equipo('quienes')");
      assert.equal(r, "CV052", "con dos filas de rol vigentes a la vez, ve lo del rol de antes");
    } finally {
      await db.exec("rollback");
    }
  });
});
