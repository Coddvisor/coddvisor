// El guion que siembra los datos inventados del ensayo de salida de la ola 5
// (arquitectura/propuestas/talento-ensayo-de-salida.md): cinco negocios con
// su aviso y cinco personas con su perfil, por las puertas de la aplicación.
// Solo corre contra una base marcada de prueba, con la marca puesta en la
// base y no en la sesión; ante cualquier otra se niega sin escribir nada.
import { createHash } from "node:crypto";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, assert, beforeEach, describe, it } from "vitest";
import {
  type BaseDelEnsayo,
  BaseQueNoEsDePrueba,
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
});
afterEach(async () => {
  await db.close();
});

/** La base del ensayo sobre PGlite: cada transacción como el dueño de la base. */
const base = (): BaseDelEnsayo => ({
  transaccion: (fn) =>
    db.transaction((tx) =>
      fn(async (sql, params = []) => (await tx.query(sql, [...params])).rows as never[]),
    ),
});

const marcar = () => db.exec("alter database postgres set coddvisor.entorno = 'prueba'");

/** Una persona del equipo de Coddvisor aprueba cada aviso pendiente por su puerta. */
async function aprobarComoEquipo(): Promise<void> {
  const cuenta = crypto.randomUUID();
  const sesion = crypto.randomUUID();
  const correo = `equipo-${cuenta}@example.com`;
  await db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await db.query(
    "insert into control.cuenta (id, nombre, correo, correo_verificado) values ($1, 'Equipo', $2, true)",
    [cuenta, correo],
  );
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour')",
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

const contar = async (sql: string, params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(sql, params)).rows[0]?.n);

const delEnsayo = () =>
  contar(
    "select (select count(*) from control.cuenta where correo like '%@example.com') + (select count(*) from nucleo.tenant) as n",
  );

describe("RF-TAL-02: el guion del ensayo de salida solo siembra en una base de prueba", () => {
  it("RF-TAL-02: ante una base sin la marca de prueba se niega y no escribe nada", async () => {
    const datos = await leerDatosDelEnsayo();
    const e = await sembrarEnsayo(base(), LLAVE, datos).catch((x: unknown) => x);
    assert.instanceOf(e, BaseQueNoEsDePrueba);
    assert.strictEqual(await delEnsayo(), 0);
  });

  it("RF-TAL-02: la marca puesta solo en la sesión no alcanza", async () => {
    await db.exec("set coddvisor.entorno = 'prueba'");
    const datos = await leerDatosDelEnsayo();
    const e = await sembrarEnsayo(base(), LLAVE, datos).catch((x: unknown) => x);
    assert.instanceOf(e, BaseQueNoEsDePrueba);
    assert.strictEqual(await delEnsayo(), 0);
  });

  it("RF-TAL-02: con otra marca en la base, también se niega", async () => {
    await db.exec("alter database postgres set coddvisor.entorno = 'produccion'");
    const e = await sembrarEnsayo(base(), LLAVE, await leerDatosDelEnsayo()).catch(
      (x: unknown) => x,
    );
    assert.instanceOf(e, BaseQueNoEsDePrueba);
    const p = await postularAlEnsayo(base(), LLAVE, await leerDatosDelEnsayo()).catch(
      (x: unknown) => x,
    );
    assert.instanceOf(p, BaseQueNoEsDePrueba);
    assert.strictEqual(await delEnsayo(), 0);
  });

  it("RF-TAL-02: los datos son inventados: correos de example.com, RUC con 99 y celulares con 900", async () => {
    const datos = await leerDatosDelEnsayo();
    assert.lengthOf(datos.negocios, 5);
    assert.lengthOf(datos.personas, 5);
    for (const n of datos.negocios) {
      assert.match(n.dueno.correo, /@example\.com$/);
      assert.match(n.ruc, /^99\d{9}$/);
    }
    for (const p of datos.personas) {
      assert.match(p.correo, /@example\.com$/);
      assert.match(p.perfil.celular, /^9000000\d\d$/);
    }
  });
});

describe("RF-TAL-02: el guion siembra los cinco negocios y las cinco personas por sus puertas", () => {
  it("RF-TAL-02: con la marca, cada negocio nace con su dueño y su aviso espera al equipo (RF-TAL-06), y cada persona tiene su perfil", async () => {
    await marcar();
    const r = await sembrarEnsayo(base(), LLAVE, await leerDatosDelEnsayo());
    assert.lengthOf(r.negocios, 5);
    assert.lengthOf(r.personas, 5);
    assert.strictEqual(await contar("select count(*) as n from nucleo.tenant"), 5);
    assert.strictEqual(
      await contar(
        "select count(*) as n from identidad.membresia where principal and situacion = 'activa'",
      ),
      5,
    );
    assert.strictEqual(
      await contar("select count(*) as n from empleo.aviso where situacion = 'en_revision'"),
      5,
    );
    assert.strictEqual(
      await contar(
        "select count(*) as n from control.revision_del_equipo where situacion = 'pendiente'",
      ),
      5,
    );
    assert.strictEqual(
      await contar(
        "select count(*) as n from empleo.perfil_postulante where cuenta_id is not null",
      ),
      5,
    );
  });

  it("RF-TAL-02: correrlo dos veces no siembra nada dos veces", async () => {
    await marcar();
    const datos = await leerDatosDelEnsayo();
    const una = await sembrarEnsayo(base(), LLAVE, datos);
    const otra = await sembrarEnsayo(base(), LLAVE, datos);
    assert.deepEqual(otra, una);
    assert.strictEqual(await contar("select count(*) as n from nucleo.tenant"), 5);
    assert.strictEqual(await contar("select count(*) as n from empleo.aviso"), 5);
    assert.strictEqual(await contar("select count(*) as n from control.cuenta"), 10);
    assert.strictEqual(await contar("select count(*) as n from empleo.perfil_postulante"), 5);
  });

  it("RF-TAL-08: con los avisos aprobados, cada persona del ensayo postula a cada aviso a la vista, una sola vez", async () => {
    await marcar();
    const datos = await leerDatosDelEnsayo();
    await sembrarEnsayo(base(), LLAVE, datos);
    // Antes de que el equipo los apruebe, no hay avisos a la vista: nadie postula.
    assert.strictEqual((await postularAlEnsayo(base(), LLAVE, datos)).postuladas, 0);
    await aprobarComoEquipo();
    const visibles = await contar(
      "select count(*) as n from empleo.aviso_publicado where situacion = 'visible'",
    );
    assert.strictEqual(visibles, 5);
    const r = await postularAlEnsayo(base(), LLAVE, datos);
    assert.strictEqual(r.postuladas, 5 * visibles);
    const otra = await postularAlEnsayo(base(), LLAVE, datos);
    assert.strictEqual(otra.postuladas, 0);
    assert.strictEqual(await contar("select count(*) as n from empleo.postulacion"), 5 * visibles);
  });
});
