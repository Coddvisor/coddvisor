// Revisión de base de 20261217100000_lo_anotado_del_equipo.sql (R13 de
// Talento, RF-TAL-25 y RF-TAL-06). Cada prueba dice cómo debería quedar y hoy
// falla. Corre con PGlite 0.4 (PostgreSQL 17); lo que hace la aplicación, con
// coddvisor_app y el equipo abierto por su portero.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  comoRol,
  comoSuperusuario,
  crearMigrador,
  cuentaDePrueba,
  MIGRADOR,
} from "./apoyo.ts";
import {
  type Equipo,
  enNegocio,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

const ESTA = "20261217100000_lo_anotado_del_equipo.sql";

/** El primer aviso de un negocio, publicado: su caso queda pendiente en la cola. */
async function casoPendiente(db: PGlite, g: Negocio): Promise<string> {
  const aviso = crypto.randomUUID();
  const opciones = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
    );
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), aviso, g.local, opciones],
    );
    await db.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [crypto.randomUUID(), aviso],
    );
  });
  const r = await db.query<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
    [aviso],
  );
  return r.rows[0]?.id as string;
}

describe("RF-TAL-25: resolver_revision mira el rol otra vez con el candado tomado", () => {
  let db: PGlite;
  let lucia: Equipo;
  let caso: string;

  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    lucia = await equipo(db);
    caso = await casoPendiente(db, await negocioNuevo(db));
  });
  afterAll(async () => {
    await db?.close();
  });

  // Lo que pasa en la base real: resolver empieza en t0 y espera el candado
  // del negocio; mientras, otra transacción cierra el rol de Lucía en su propio
  // instante t1 > t0 (vigente_hasta = now() de esa transacción) y confirma. La
  // segunda llamada a revisar_equipo ve la fila nueva, pero equipo_puede la
  // compara con now(), que sigue siendo t0: el rol todavía rige y decide.
  // Aquí se reproduce en una sola transacción: vigente_hasta queda en un
  // instante posterior al inicio de la transacción y anterior a la llamada.
  // Se cierra la vigencia del rol en el catálogo y no la fila de la persona: esa
  // es del piso y, con una cuenta abierta en la misma transacción, la base no deja
  // cambiarla (proteger_el_piso). En la base real la cierra otra transacción.
  it("RF-TAL-25: si mientras esperaba el candado se cerró la vigencia de su rol, no decide", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        lucia.cuenta,
        lucia.sesion,
      ]);
      await comoSuperusuario(db);
      await db.query(
        "update control.rol_del_equipo set vigente_hasta = clock_timestamp() where codigo = 'revisor'",
      );
      await db.query("select pg_sleep(0.02)");
      await comoRol(db, "coddvisor_app");
      const codigo = await codigoDeError(db, "select empleo.resolver_revision($1, true, null)", [
        caso,
      ]);
      assert.equal(codigo, "CV052", "decidió con un rol que ya no regía");
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-25: lo que la foto dice de las funciones y columnas que cambian", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db?.close();
  });

  const comentario = async (sql: string) =>
    (await db.query<{ c: string | null }>(`select ${sql} as c`)).rows[0]?.c ?? "";

  it("RF-TAL-25: el comentario del trabajo nombra la fase 6 y su política", async () => {
    const c = await comentario(
      "obj_description('empleo.trabajo_anonimizar_vencidos(integer,uuid,boolean)'::regprocedure, 'pg_proc')",
    );
    assert.include(c, "anios_con_nombre_en_lo_anotado", "el comentario no dice la fase 6");
  });

  it("RF-TAL-25: el comentario de resolver_revision dice que anota la decisión", async () => {
    const c = await comentario(
      "obj_description('empleo.resolver_revision(uuid,boolean,text,text)'::regprocedure, 'pg_proc')",
    );
    assert.include(c, "lectura_del_equipo", "el comentario no dice que la decisión queda anotada");
  });

  it("RF-TAL-25: creado_en de lo anotado dice que también es cuándo decidió", async () => {
    const c = await comentario(
      "col_description('control.lectura_del_equipo'::regclass, (select a.attnum from pg_attribute a where a.attrelid = 'control.lectura_del_equipo'::regclass and a.attname = 'creado_en'))",
    );
    assert.include(c, "decid", `el comentario dice solo «${c}»`);
  });
});

describe("02 BD-15: la migración sobre una base con lo anotado de antes", () => {
  let db: PGlite;
  let vieja: string;
  let candados: { rel: string; mode: string }[] = [];

  beforeAll(async () => {
    db = await baseVacia();
    await crearMigrador(db);
    const todas = await migracionesDe("talento-comunidad");
    await aplicarMigraciones(
      (s) => db.exec(s),
      todas.filter((m) => m.nombre < ESTA),
      MIGRADOR,
    );
    // Una lectura de la cola de hace tres años, anotada antes de esta migración.
    const cuenta = await cuentaDePrueba(db);
    vieja = crypto.randomUUID();
    await db.query(
      "insert into control.lectura_del_equipo (id, cuenta_id, puerta, creado_en) values ($1, $2, 'cola', now() - interval '3 years')",
      [vieja, cuenta],
    );
    // Se aplica como el aplicador, pero se miran sus candados antes de confirmar.
    const sql = todas.find((m) => m.nombre === ESTA)?.sql as string;
    await db.exec(`begin;\nset local role ${MIGRADOR};\n${sql}\n;\nreset role;`);
    candados = (
      await db.query<{ rel: string; mode: string }>(
        `select n.nspname || '.' || c.relname as rel, l.mode
           from pg_locks l join pg_class c on c.oid = l.relation
           join pg_namespace n on n.oid = c.relnamespace
          where l.pid = pg_backend_pid() and c.relkind in ('r', 'p')
            and n.nspname not in ('pg_catalog', 'pg_toast', 'information_schema')`,
      )
    ).rows;
    await db.exec("commit");
  });
  afterAll(async () => {
    await db?.close();
  });

  it("02 BD-15: una tabla que no se trabó al empezar no sube de modo a mitad del archivo", () => {
    const alEmpezar = [
      "control.revision_del_equipo",
      "control.lectura_del_equipo",
      "empleo.politica",
    ];
    const porTabla = new Map<string, string[]>();
    for (const { rel, mode } of candados) {
      if (alEmpezar.includes(rel)) continue;
      porTabla.set(rel, [...(porTabla.get(rel) ?? []), mode]);
    }
    const suben = [...porTabla].filter(([, modos]) => modos.length > 1);
    assert.deepEqual(suben, [], "tablas cuyo candado sube de modo dentro de la migración");
  });

  it("BD-09: lo anotado antes de la migración no dice que cambió al migrar", async () => {
    const r = await db.query<{ igual: boolean }>(
      "select actualizado_en = creado_en as igual from control.lectura_del_equipo where id = $1",
      [vieja],
    );
    assert.isTrue(r.rows[0]?.igual, "actualizado_en quedó con la hora de la migración");
  });
});
