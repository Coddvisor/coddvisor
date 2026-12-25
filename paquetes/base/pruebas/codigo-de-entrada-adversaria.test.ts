// Revisión adversaria de R47 de Talento, solicitud 2 (RF-TAL-55): estados que no
// deberían existir y datos personales que podrían salir, buscados con las puertas y con
// el rol que las ejecuta.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import { enPersona, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const nuevo = () => crypto.randomUUID();
const correoNuevo = () => `rosa-${nuevo()}@example.com`;
const resumenDe = (id: string, codigo: string) => sha(`${id}|${codigo}`);
const BIEN = "482913";
const MAL = "111111";

const una = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T;
/** Corre fn con el rol de Better Auth, y confirma. */
async function comoElServidor<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_autenticacion");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
interface Respuesta {
  resultado: string;
  id: string;
  quedan?: number;
  segundos?: number;
  cuentaId?: string;
}
async function pedir(correo: string, anterior: string | null = null, conexion = sha(nuevo())) {
  const id = nuevo();
  return comoElServidor(
    async () =>
      (
        await una<{ r: Respuesta }>(
          "select identidad.pedir_codigo($1, $2, 'entrar', $3, $4, $5, $6) as r",
          [nuevo(), id, correo, conexion, resumenDe(id, BIEN), anterior],
        )
      ).r,
  );
}
const envio = (id: string, salio: boolean) =>
  comoElServidor(() => db.query("select identidad.anotar_envio_del_codigo($1, $2)", [id, salio]));
const comprobarSuelto = async (id: string, op: string, escrito: string) =>
  (
    await una<{ r: Respuesta }>("select identidad.comprobar_codigo($1, $2, 'entrar', $3) as r", [
      id,
      op,
      resumenDe(id, escrito),
    ])
  ).r;
const comprobar = (id: string, escrito: string, op = nuevo()) =>
  comoElServidor(() => comprobarSuelto(id, op, escrito));
const resolver = async (id: string, op: string, correo: string, nombre = false) =>
  (
    await una<{ r: Respuesta }>("select identidad.resolver_codigo($1, $2, $3, $4) as r", [
      id,
      op,
      correo,
      nombre,
    ])
  ).r;
async function sesionNueva(cuenta: string): Promise<string> {
  const sesion = nuevo();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '7 days', 'codigo')",
    [sesion, cuenta, sha(sesion)],
  );
  return sesion;
}
const anotar = (id: string, op: string, sesion: string) =>
  db.query("select identidad.anotar_sesion_del_codigo($1, $2, $3)", [id, op, sesion]);
/** La ruta de comprobar, entera. */
const entrar = (id: string, correo: string, op = nuevo()) =>
  comoElServidor(async () => {
    const c = await comprobarSuelto(id, op, BIEN);
    if (c.resultado !== "acertado") return c.resultado;
    const r = await resolver(id, op, correo);
    if (r.cuentaId) await anotar(id, op, await sesionNueva(r.cuentaId));
    return r.resultado;
  });
const vivas = async (correo: string) =>
  (
    await db.query<{ id: string }>(
      "select s.id from control.sesion s join control.cuenta c on c.id = s.cuenta_id where c.correo = $1 and s.estado = 'activo'",
      [correo],
    )
  ).rows.map((f) => f.id);
/** Cierra sus sesiones como lo hace Better Auth al salir. */
const salir = (cuenta: string) =>
  comoElServidor(() =>
    db.query("update control.sesion set estado = 'eliminado' where cuenta_id = $1", [cuenta]),
  );
/** Hace como si ese código se hubiera pedido hace tanto más. */
async function pasaron(id: string, cuanto: string) {
  await db.exec("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await db.query(
    `update control.codigo_de_entrada set pedido_en = pedido_en - interval '${cuanto}', vence_en = vence_en - interval '${cuanto}' where id = $1`,
    [id],
  );
  await db.exec("alter table control.codigo_de_entrada enable always trigger solo_avanza");
}

describe("R47, solicitud 2: estados que no deberían existir", () => {
  it("RF-TAL-55: A. quien salió no vuelve a entrar repitiendo la operación del código usado", async () => {
    const correo = correoNuevo();
    const cuenta = await cuentaDePrueba(db, correo);
    const { id } = await pedir(correo);
    const op = nuevo();
    assert.equal(await entrar(id, correo, op), "entra");
    await salir(cuenta);
    assert.lengthOf(await vivas(correo), 0);
    const otraVez = await entrar(id, correo, op);
    assert.deepEqual(
      { otraVez, vivas: (await vivas(correo)).length },
      { otraVez: "usado", vivas: 0 },
    );
  });

  it("RF-TAL-55: C. si el que lo reemplazó no pudo salir, no hace esperar", async () => {
    const correo = correoNuevo();
    const uno = await pedir(correo);
    await envio(uno.id, true);
    await pasaron(uno.id, "2 minutes");
    const dos = await pedir(correo, uno.id);
    assert.equal(dos.resultado, "pedido");
    await envio(dos.id, false);
    // La otra pestaña (o la respuesta que se perdió) todavía trae el primero.
    assert.equal((await pedir(correo, uno.id)).resultado, "pedido");
  });

  it("RF-TAL-55: D. con los intentos gastados ni el correcto abre, aunque el número haya bajado", async () => {
    const correo = correoNuevo();
    const { id } = await pedir(correo);
    for (let i = 0; i < 3; i++) await comprobar(id, MAL);
    await db.exec(
      "update identidad.regla set valor = 3 where clave = 'identidad.intentos_del_codigo'",
    );
    try {
      assert.equal((await comprobar(id, BIEN)).resultado, "agotado");
    } finally {
      await db.exec(
        "update identidad.regla set valor = 5 where clave = 'identidad.intentos_del_codigo'",
      );
    }
  });

  it("RF-TAL-55: E. un código que ya abrió una sesión no pasa a no haber salido", async () => {
    const correo = correoNuevo();
    await cuentaDePrueba(db, correo);
    const { id } = await pedir(correo);
    assert.equal(await entrar(id, correo), "entra");
    await envio(id, false);
    const f = await una<{ situacion: string; envio: string }>(
      "select situacion, envio from control.codigo_de_entrada where id = $1",
      [id],
    );
    assert.notDeepEqual(f, { situacion: "usado", envio: "no_salio" });
  });

  it("RF-TAL-55: F. una sesión no puede ser la que abrieron dos códigos", async () => {
    const correo = correoNuevo();
    await cuentaDePrueba(db, correo);
    const [a, b] = [await pedir(correo), await pedir(correo)];
    let sesion = "";
    for (const { id } of [a, b])
      await comoElServidor(async () => {
        const op = nuevo();
        await comprobarSuelto(id, op, BIEN);
        const r = await resolver(id, op, correo);
        sesion ||= await sesionNueva(r.cuentaId as string);
        await anotar(id, op, sesion);
      }).catch((e: { code?: string }) => assert.equal(e.code, "CV380"));
    const f = await una<{ n: number }>(
      "select count(*)::int as n from control.codigo_de_entrada where sesion_id = $1",
      [sesion],
    );
    assert.equal(f.n, 1);
  });

  it("RF-TAL-55: G. la sesión que cerró una repetición no vuelve a abrirse", async () => {
    const correo = correoNuevo();
    await cuentaDePrueba(db, correo);
    const { id } = await pedir(correo);
    const op = nuevo();
    await entrar(id, correo, op);
    const [primera] = await vivas(correo);
    await entrar(id, correo, op);
    await comoElServidor(() =>
      db.query("update control.sesion set estado = 'activo' where id = $1", [primera]),
    ).catch(() => {});
    assert.lengthOf(await vivas(correo), 1);
  });

  it("RF-TAL-55: H. sumar_google no dice que quedó un Google que está eliminado", async () => {
    const cuenta = await cuentaDePrueba(db);
    const google = `sub-${nuevo()}`;
    const sumar = () =>
      comoElServidor(
        async () =>
          (
            await una<{ ok: boolean }>("select identidad.sumar_google($1, $2, 'openid') as ok", [
              cuenta,
              google,
            ])
          ).ok,
      );
    assert.isTrue(await sumar());
    await comoElServidor(() =>
      db.query("update control.proveedor_cuenta set estado = 'eliminado' where cuenta_id = $1", [
        cuenta,
      ]),
    );
    const dijo = await sumar();
    const { n } = await una<{ n: number }>(
      "select count(*)::int as n from control.proveedor_cuenta where cuenta_id = $1 and estado = 'activo'",
      [cuenta],
    );
    assert.equal(dijo, n === 1, `dijo ${dijo} con ${n} Google vivos`);
  });

  it("RF-TAL-55: A2. ni por la ruta del nombre, donde no hace falta ni el código", async () => {
    const correo = correoNuevo();
    await db.query(
      "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 day')",
      [correo],
    );
    const { id } = await pedir(correo);
    assert.equal(await entrar(id, correo), "falta_nombre");
    const op = nuevo();
    const decirElNombre = () =>
      comoElServidor(async () => {
        const r = await resolver(id, op, correo, true);
        let cuenta = r.cuentaId;
        if (r.resultado === "nace") {
          cuenta = nuevo();
          await db.query(
            "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Rosa Quispe', $2, true)",
            [cuenta, correo],
          );
        }
        if (cuenta) await anotar(id, op, await sesionNueva(cuenta));
        return { resultado: r.resultado, cuenta };
      });
    const { resultado, cuenta } = await decirElNombre();
    assert.equal(resultado, "nace");
    await salir(cuenta as string);
    assert.equal((await decirElNombre()).resultado, "usado");
    assert.lengthOf(await vivas(correo), 0);
  });

  it("RF-TAL-55: J. un correo con otra letra (K de kelvin) no entra a la cuenta de mike", async () => {
    const resto = `-${nuevo()}@example.com`;
    await cuentaDePrueba(db, `mike${resto}`);
    const parecido = `mi\u212Ae${resto}`;
    const { id } = await pedir(parecido);
    assert.notEqual(await entrar(id, parecido), "entra");
  });
});

/** Todo lo que un error de la base lleva al servidor y a su registro. */
async function loQueDice(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
  } catch (e) {
    const x = e as { message?: string; detail?: string; where?: string; hint?: string };
    return [x.message, x.detail, x.where, x.hint].join("\n");
  }
  return assert.fail("no falló");
}
const pedirCon = (o: { correo: string; conexion?: string; resumen?: string; para?: string }) =>
  comoElServidor(
    async () =>
      (
        await una<{ r: { resultado: string; id: string; segundos: number } }>(
          "select identidad.pedir_codigo($1, $2, $3, $4, $5, $6, null) as r",
          [
            nuevo(),
            nuevo(),
            o.para ?? "entrar",
            o.correo,
            o.conexion ?? sha(nuevo()),
            o.resumen ?? sha("482913"),
          ],
        )
      ).r,
  );
const huellaDe = async (correo: string) =>
  (await una<{ h: string }>("select identidad.huella_del_correo($1) as h", [correo])).h;

describe("RNF-PRI-06, RF-TAL-16: ningún dato personal sale de donde debe", () => {
  it("RNF-PRI-06: si llega la dirección de internet sin resumir, el error no la repite", async () => {
    const dice = await loQueDice(() =>
      pedirCon({ correo: correoNuevo(), conexion: "190.12.34.56" }),
    );
    assert.notInclude(dice, "190.12.34.56");
  });

  it("RNF-PRI-06: si llega el código sin resumir, el error no lo repite", async () => {
    const dice = await loQueDice(() => pedirCon({ correo: correoNuevo(), resumen: "482913" }));
    assert.notInclude(dice, "482913");
  });

  it("RNF-PRI-06: Better Auth no consigue la huella de un correo con un pedido mal hecho", async () => {
    const correo = correoNuevo();
    const dice = await loQueDice(() => pedirCon({ correo, para: "otra" }));
    assert.notInclude(dice, await huellaDe(correo));
  });

  it("RF-TAL-55: un correo con un tabulador al final no tiene otra huella ni otro tope", async () => {
    const correo = correoNuevo();
    assert.equal(await huellaDe(`${correo}\t`), await huellaDe(correo));
  });

  it("RF-TAL-16: de una integrante olvidada, sus fechas no la encuentran por la sesión", async () => {
    const g = await negocioNuevo(db);
    const { correo } = await una<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [g.cuenta],
    );
    const { id } = await pedirCon({ correo });
    await comoElServidor(async () => {
      const op = nuevo();
      await db.query("select identidad.comprobar_codigo($1, $2, 'entrar', $3)", [
        id,
        op,
        sha("482913"),
      ]);
      await db.query("select identidad.resolver_codigo($1, $2, $3, false)", [id, op, correo]);
      const s = nuevo();
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'codigo')",
        [s, g.cuenta, sha(s)],
      );
      await db.query("select identidad.anotar_sesion_del_codigo($1, $2, $3)", [id, op, s]);
    });
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    const de = await db.query<{ correo: string }>(
      `select u.correo from control.codigo_de_entrada c
         join control.sesion s on s.creado_en = c.acertado_en and s.entro_con = 'codigo'
         join control.cuenta u on u.id = s.cuenta_id
        where c.id = $1 and c.vaciado_en is not null`,
      [id],
    );
    assert.deepEqual(de.rows, []);
  });

  it("RNF-PRI-06: la base no guarda resúmenes de las tres columnas ni de sus índices", async () => {
    await db.exec("analyze control.codigo_de_entrada");
    const r = await db.query<{ attname: string }>(
      "select tablename, attname from pg_stats where schemaname = 'control' and (tablename like 'codigo_de_entrada%') and attname ~ 'huella|resumen'",
    );
    assert.deepEqual(r.rows, []);
  });
});
