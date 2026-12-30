// RF-TAL-55, RF-TAL-01 (R47 de Talento, T42, decisión 12): acertar un código saca al
// Google que no asegura el correo de la cuenta. La fila no se borra: deja de contar.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const nuevo = () => crypto.randomUUID();
/** Como Better Auth, y confirma. */
async function comoElServidor<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("begin; set local role coddvisor_autenticacion;");
  try {
    const r = await fn();
    await db.exec("commit");
    return r;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
const siONo = async (consulta: string, params: unknown[]) =>
  (await db.query<{ ok: boolean }>(`select ${consulta} as ok`, params)).rows[0]?.ok;
const sumar = (cuenta: string, google: string) =>
  comoElServidor(() => siONo("identidad.sumar_google($1, $2, 'openid')", [cuenta, google]));
const soltar = (cuenta: string) =>
  comoElServidor(() => siONo("identidad.soltar_google($1)", [cuenta]));
const NACE = `insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con)
  values ($1, $2, repeat(replace(gen_random_uuid()::text, '-', ''), 2), now() + interval '7 days', $3)`;
async function sesion(cuenta: string, entroCon: string | null) {
  const id = nuevo();
  await comoElServidor(() => db.query(NACE, [id, cuenta, entroCon]));
  return id;
}
const vivas = async (cuenta: string) =>
  (
    await db.query<{ id: string }>(
      "select id from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [cuenta],
    )
  ).rows.map((f) => f.id);
const googles = async (cuenta: string) =>
  (
    await db.query<{ google: string; estado: string }>(
      `select id_en_proveedor as google, estado from control.proveedor_cuenta
        where cuenta_id = $1 order by creado_en, id`,
      [cuenta],
    )
  ).rows;
async function conGoogle(correo = `rosa-${nuevo()}@example.com`) {
  const cuenta = await cuentaDePrueba(db, correo);
  const google = `sub-${nuevo()}`;
  assert.isTrue(await sumar(cuenta, google));
  return { cuenta, google };
}

describe("RF-TAL-55, RF-TAL-01: soltar el Google que no asegura el correo", () => {
  it("RF-TAL-55: el Google soltado ya no es de la cuenta, y se cierran las sesiones que abrió", async () => {
    const { cuenta, google } = await conGoogle();
    await sesion(cuenta, "google");
    // La que no dijo cómo nació tampoco se queda abierta: no se sabe de quién es.
    await sesion(cuenta, null);
    const conCodigo = await sesion(cuenta, "codigo");
    const otra = await conGoogle();
    const ajena = await sesion(otra.cuenta, "google");

    assert.isTrue(await soltar(cuenta));
    const [soltado, ...mas] = await googles(cuenta);
    assert.equal(soltado?.estado, "eliminado");
    assert.isEmpty(mas);
    // Sin su identificador: nada lo reconoce como de la cuenta.
    assert.match(soltado?.google ?? "", /^soltado:/);
    assert.notInclude(soltado?.google ?? "", google);
    assert.deepEqual(await vivas(cuenta), [conCodigo]);
    // Lo de otra cuenta no se toca.
    assert.deepEqual(await googles(otra.cuenta), [{ google: otra.google, estado: "activo" }]);
    assert.deepEqual(await vivas(otra.cuenta), [ajena]);
    // Repetirlo no cambia nada.
    assert.isFalse(await soltar(cuenta));
    assert.deepEqual(await vivas(cuenta), [conCodigo]);
  });

  it("RF-TAL-55: con Gmail no cambia nada", async () => {
    const { cuenta, google } = await conGoogle(`rosa-${nuevo()}@gmail.com`);
    const abierta = await sesion(cuenta, "google");
    assert.isFalse(await soltar(cuenta));
    assert.deepEqual(await googles(cuenta), [{ google, estado: "activo" }]);
    assert.deepEqual(await vivas(cuenta), [abierta]);
  });

  it("RF-TAL-55: un correo que solo se parece a Gmail no es de Gmail", async () => {
    for (const dominio of ["gmail.com.example", "nogmail.com", "sub.gmail.com", "gmailxcom"]) {
      const { cuenta } = await conGoogle(`rosa-${nuevo()}@${dominio}`);
      assert.isTrue(await soltar(cuenta), dominio);
    }
  });

  it("RF-TAL-55: se puede volver a sumar, a la misma cuenta o a otra, y a una sola", async () => {
    const { cuenta, google } = await conGoogle();
    await soltar(cuenta);
    assert.isTrue(await sumar(cuenta, google));
    assert.deepEqual(
      (await googles(cuenta)).map((g) => g.estado),
      ["eliminado", "activo"],
    );
    const otra = await cuentaDePrueba(db);
    assert.isFalse(await sumar(otra, google));
    await soltar(cuenta);
    assert.isTrue(await sumar(otra, google));
    assert.isFalse(await sumar(cuenta, google));
  });

  it("RF-TAL-01: el mismo Google no queda vivo en dos cuentas, tampoco escribiéndolo directo", async () => {
    const { google } = await conGoogle();
    const otra = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor) values (gen_random_uuid(), $1, 'google', $2)",
          [otra, google],
        ),
        "23505",
      );
    });
  });

  it("RF-TAL-55: con el Google soltado no nace otra sesión de Google; con un código, sí", async () => {
    const { cuenta, google } = await conGoogle();
    await soltar(cuenta);
    for (const entroCon of ["google", null])
      await enTransaccion(db, async () => {
        await db.exec("set local role coddvisor_autenticacion");
        assert.equal(await codigoDeError(db, NACE, [nuevo(), cuenta, entroCon]), "CV381");
      });
    const conCodigo = await sesion(cuenta, "codigo");
    // Vuelto a sumar, abre como siempre.
    await sumar(cuenta, google);
    const deGoogle = await sesion(cuenta, "google");
    assert.sameMembers(await vivas(cuenta), [conCodigo, deGoogle]);
  });

  it("RF-TAL-16: olvidar a quien se llevó ese Google a su propia cuenta no lo deja en la de antes", async () => {
    const { cuenta, google } = await conGoogle();
    await soltar(cuenta);
    const suya = await cuentaDePrueba(db);
    assert.isTrue(await sumar(suya, google));
    await db.query("select identidad.olvidar_cuenta($1)", [suya]);
    const quedan = await db.query(
      "select 1 from control.proveedor_cuenta where id_en_proveedor = $1",
      [google],
    );
    assert.isEmpty(quedan.rows);
  });

  it("RF-TAL-55: una cuenta sin Google, o que no existe, no cambia", async () => {
    const cuenta = await cuentaDePrueba(db);
    const abierta = await sesion(cuenta, "codigo");
    assert.isFalse(await soltar(cuenta));
    assert.deepEqual(await vivas(cuenta), [abierta]);
    assert.isFalse(await soltar(nuevo()));
  });

  it("RF-TAL-01: la aplicación no suelta un Google, y sin decir de quién es un error", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select identidad.soltar_google($1)", [nuevo()]),
        "42501",
      );
    });
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(await codigoDeError(db, "select identidad.soltar_google(null)", []), "22004");
    });
  });
});
