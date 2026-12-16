// El guion del ensayo de salida, desde la revisión adversaria de R7: solo salta
// lo que la regla rechaza y se puede repetir después de olvidar a alguien.
import { createHash } from "node:crypto";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, assert, beforeEach, describe, it } from "vitest";
import {
  type BaseDelEnsayo,
  type Consultar,
  conCorreosDeLosDuenos,
  leerDatosDelEnsayo,
  postularAlEnsayo,
  sembrarEnsayo,
} from "../src/ensayo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let db: PGlite;
beforeEach(async () => {
  db = await baseMigrada();
  await sembrarPeru(async (sql, params) => {
    await db.query(sql, [...(params ?? [])]);
  });
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  await db.exec("alter database postgres set coddvisor.entorno = 'prueba'");
});
afterEach(async () => {
  await db.close();
});

/** La base del ensayo sobre PGlite; si `romper` dice que sí, la consulta falla con ese error. */
const base = (romper?: (sql: string) => Error | null): BaseDelEnsayo => ({
  transaccion: (fn) =>
    db.transaction((tx) => {
      const q: Consultar = async (sql, params = []) => {
        const e = romper?.(sql);
        if (e) throw e;
        return (await tx.query(sql, [...params])).rows as never[];
      };
      return fn(q);
    }),
});

async function aprobarTodo(): Promise<void> {
  const cuenta = crypto.randomUUID();
  const sesion = crypto.randomUUID();
  const correo = `equipo-${cuenta}@example.com`;
  await db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await db.query(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Equipo', $2, true)",
    [cuenta, correo],
  );
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
    [cuenta],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  const casos = await db.query<{ id: string }>(
    "select id from control.revision_del_equipo where situacion = 'pendiente'",
  );
  for (const { id } of casos.rows)
    await db.transaction(async (tx) => {
      await tx.exec("set local role coddvisor_app");
      await tx.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, cuenta, sesion]);
      await tx.query("select empleo.resolver_revision($1, true, null)", [id]);
    });
}

describe("postularAlEnsayo no se traga errores que no son un rechazo de la regla", () => {
  it("una conexión caída (code 'ECONNRESET', de Node) no cuenta como «rechazada por la base»", async () => {
    const datos = await leerDatosDelEnsayo();
    await sembrarEnsayo(base(), LLAVE, datos);
    await aprobarTodo();
    const cortada = (sql: string) =>
      sql.includes("empleo.postular(")
        ? Object.assign(new Error("se cortó la conexión"), { code: "ECONNRESET" })
        : null;
    const r = await postularAlEnsayo(base(cortada), LLAVE, datos).catch((e: unknown) => e);
    assert.instanceOf(r, Error, `el guion terminó sin error y dijo ${JSON.stringify(r)}`);
  });

  it("un permiso que falta (42501) no cuenta como «rechazada por la base»", async () => {
    const datos = await leerDatosDelEnsayo();
    await sembrarEnsayo(base(), LLAVE, datos);
    await aprobarTodo();
    await db.exec(
      "revoke execute on function empleo.postular(uuid, uuid, integer, integer) from coddvisor_app",
    );
    const r = await postularAlEnsayo(base(), LLAVE, datos).catch((e: unknown) => e);
    assert.instanceOf(r, Error, `el guion terminó sin error y dijo ${JSON.stringify(r)}`);
  });
});

describe("el guion se puede repetir", () => {
  it("después de olvidar a una persona del ensayo, volver a sembrar no falla", async () => {
    const datos = await leerDatosDelEnsayo();
    const una = await sembrarEnsayo(base(), LLAVE, datos);
    const persona = una.personas[0]?.cuenta as string;
    await db.transaction(async (tx) => {
      await tx.exec("set local role coddvisor_app");
      await tx.query("select portero.abrir_persona($1, $2)", [LLAVE, persona]);
      await tx.query("select empleo.olvidar_persona(gen_random_uuid())");
    });
    const otra = await sembrarEnsayo(base(), LLAVE, datos).catch((e: unknown) => e);
    assert.notInstanceOf(otra, Error, String((otra as Error)?.message));
  });
});

describe("los dueños de ensayo pueden entrar con Google", () => {
  it("con los correos del entorno, cada dueño de ensayo toma el suyo, en orden", async () => {
    const datos = await leerDatosDelEnsayo();
    const correos = datos.negocios.map((_, i) => `prueba-${i}@gmail.com`);
    const con = conCorreosDeLosDuenos(datos, correos.join(", "));
    assert.deepEqual(
      con.negocios.map((n) => n.dueno.correo),
      correos,
    );
    assert.deepEqual(con.personas, datos.personas);
  });

  it("sin los correos, quedan los de example.com; con una cantidad distinta, se niega", async () => {
    const datos = await leerDatosDelEnsayo();
    assert.deepEqual(conCorreosDeLosDuenos(datos, undefined), datos);
    assert.throws(() => conCorreosDeLosDuenos(datos, "uno@gmail.com"), /5 correos/);
  });
});
