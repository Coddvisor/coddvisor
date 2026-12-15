// Revisión adversaria de R9 s4 (T40 y T41): estados que nunca deben existir tras
// «preparar la base de Talento». Cada prueba que falla muestra un estado
// imposible alcanzado por la puerta pública (prepararCuentas y prepararClaves).
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { type Ejecutor, prepararClaves, prepararCuentas } from "../src/preparar-talento.ts";

let db: PGlite;

function ejecutorDe(pg: PGlite): Ejecutor {
  return {
    async consultar(sql, params = []) {
      const r = await pg.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await pg.exec(guion);
      } catch (e) {
        await pg.exec("rollback");
        throw e;
      }
    },
  };
}

const REF = "abcdefghijklmnopqrst";
const opciones = (modo: "crear" | "rotar") => ({
  modo,
  conexion: `postgresql://postgres.${REF}:x@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`,
  proyecto: REF as string | undefined,
  cifrado: "require" as const,
  guardarSecretos: async () => {},
  enmascarar: () => {},
});
const cuenta = async (correo: string) => {
  await db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 hour')",
    [correo],
  );
  return (
    await db.query<{ id: string }>(
      "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (gen_random_uuid(), 'Persona de Prueba', $1, true) returning id",
      [correo],
    )
  ).rows[0]?.id as string;
};
const n = async (sql: string, p: unknown[] = []) =>
  Number((await db.query<{ n: string }>(sql, p)).rows[0]?.n);

beforeAll(async () => {
  db = await baseMigrada();
  await prepararClaves(ejecutorDe(db), opciones("crear"), () => {});
}, 120_000);
afterAll(async () => {
  await db?.close();
});

describe("estado imposible: un rol de entrada con más permisos de los que la preparación da", () => {
  const rol = "coddvisor_entrada_servidor";
  const intentar = async () => {
    try {
      await prepararClaves(ejecutorDe(db), opciones("rotar"), () => {});
    } catch (e) {
      return (e as Error).message;
    }
    return "";
  };

  it("un permiso directo sobre una tabla de control: debe detener la rotación", async () => {
    await db.exec(`grant select, update on control.cuenta to ${rol}`);
    const dijo = await intentar();
    await db.exec(`revoke all on control.cuenta from ${rol}`);
    assert.match(
      dijo,
      /permisos de más/,
      "el rol tiene un permiso directo y la preparación siguió",
    );
  });

  it("ser dueño de un objeto: debe detener la rotación", async () => {
    await db.exec(`create schema extra_del_rol authorization ${rol}`);
    const dijo = await intentar();
    await db.exec("drop schema extra_del_rol");
    assert.match(dijo, /permisos de más/, "el rol es dueño de un esquema y la preparación siguió");
  });

  it("tomar su rol con la opción de dárselo a otros (admin option): debe detener la rotación", async () => {
    await db.exec(`grant coddvisor_app to ${rol} with admin option`);
    const dijo = await intentar();
    await db.exec(`revoke admin option for coddvisor_app from ${rol}`);
    assert.match(
      dijo,
      /permisos de más/,
      "el rol puede repartir coddvisor_app y la preparación siguió",
    );
  });

  it("un valor propio del rol (alter role set): debe detener la rotación", async () => {
    await db.exec(`alter role ${rol} set session_replication_role = replica`);
    const dijo = await intentar();
    await db.exec(`alter role ${rol} reset session_replication_role`);
    assert.match(
      dijo,
      /permisos de más|de menos/,
      "el rol salta los disparadores y la preparación siguió",
    );
  });

  it("sin heredar lo que toma (noinherit, permisos de menos): debe detener la rotación", async () => {
    await db.exec(`alter role ${rol} noinherit`);
    const dijo = await intentar();
    await db.exec(`alter role ${rol} inherit`);
    assert.match(dijo, /permisos de más o de menos/, "el rol no hereda y la preparación siguió");
  });
});

describe("dos personas atendiendo la cola tras cambiar el correo", () => {
  // Decisión: esta preparación nunca retira a nadie del equipo. Si cambia de
  // quien atiende la cola, dice que hay otra cuenta con lugar y deja el retiro a
  // una migración que apruebe un administrador. Quitar un acceso en silencio, por
  // un secreto del entorno, sería peor que avisar.
  it("al cambiar TALENTO_CORREO_COLA de A a B, la corrida avisa que A sigue con lugar y no lo retira", async () => {
    await cuenta("a-cola@example.com");
    await cuenta("b-cola@example.com");
    await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: "a-cola@example.com" }, () => {});
    const dicho: string[] = [];
    await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: "b-cola@example.com" }, (l) =>
      dicho.push(l),
    );
    const abiertas = await n(
      `select count(*) as n from control.equipo_coddvisor e join control.cuenta c on c.id = e.cuenta_id
        where c.correo in ('a-cola@example.com','b-cola@example.com') and e.estado = 'activo' and e.vigente_hasta is null`,
    );
    assert.strictEqual(abiertas, 2, "no retira a nadie por su cuenta");
    assert.match(dicho.join("\n"), /cuenta\(s\) más con lugar para leer la cola/);
    assert.notMatch(dicho.join("\n"), /a-cola@example\.com/);
  });
});

describe("estado imposible: una corrida que deja las invitaciones sin hacer por la cola", () => {
  it("quien atiende la cola con un lugar que vence mañana no debe tumbar las invitaciones de todos", async () => {
    const id = await cuenta("temporal@example.com");
    await db.query(
      `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
       values (nucleo.uuid_nuevo(), $1, 'revisor', now() - interval '1 day', now() + interval '1 day', 'talento', 'piso')`,
      [id],
    );
    let error = "";
    try {
      await prepararCuentas(
        ejecutorDe(db),
        { invitadas: ["nueva-persona@example.com"], cola: "temporal@example.com" },
        () => {},
      );
    } catch (e) {
      error = (e as Error).message;
    }
    assert.strictEqual(error, "", "toda la corrida falló y la invitada no quedó invitada");
  });
});

describe("estado imposible: la llave del portero repetida o de otro sistema (no se logró: la base lo impide)", () => {
  it("una llave que ya es de otro sistema no puede ponerse como la de Talento, y no deja nada a medias", async () => {
    const { createHash } = await import("node:crypto");
    const llave = "a".repeat(64);
    const resumen = createHash("sha256").update(llave).digest("hex");
    const sistema = (
      await db.query<{ codigo: string }>(
        "select codigo from control.sistema_del_equipo where codigo <> 'talento' limit 1",
      )
    ).rows[0]?.codigo;
    assert.ok(sistema, "debe haber otro sistema");
    await db.query("select portero.poner_llave_de($1, $2)", [resumen, sistema]);
    const antes = await n("select count(*) as n from control.llave_del_portero");
    let error = "";
    try {
      await prepararClaves(
        ejecutorDe(db),
        { ...opciones("rotar"), generar: { clave: () => "b".repeat(64), llave: () => llave } },
        () => {},
      );
    } catch (e) {
      error = (e as Error).message;
    }
    assert.match(error, /deshizo entera/);
    assert.strictEqual(await n("select count(*) as n from control.llave_del_portero"), antes);
  });
});
