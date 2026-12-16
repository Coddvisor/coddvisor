// Olvidar a la persona ocurre entero o no ocurre, aunque haya algo escrito en
// la puerta de la transacción (RF-TAL-16, RNF-SEG-01, BD-14). Lo encontró la
// revisión adversaria de R11: desde R11, aislamiento no deja ver lo propio
// con algo escrito en coddvisor.puerta, y olvidar juntaba las postulaciones
// antes de abrir su puerta. Respondía que la persona quedó olvidada y dejaba
// su copia, su celular y su conversación a la vista del negocio.
//
// Dos arreglos, cada uno con su prueba: una puerta de la persona no empieza
// con algo escrito en la puerta (CV099, y nada cambia), y olvidar_persona_de
// abre su puerta antes de juntar lo de la persona, venga de donde venga.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, MIGRADOR } from "./apoyo.ts";
import { hastaLaEntrevista, type Postulante, postulante } from "./salida.ts";
import {
  avisoVisible,
  enNegocio,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let g: Negocio;
let aviso: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  g = await negocioNuevo(db);
  aviso = await avisoVisible(db, g, t);
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Lo que queda de la persona y de una de sus postulaciones. */
async function loQueQueda(p: Postulante, id: string) {
  const postulacion = (
    await db.query<{
      cuenta_id: string | null;
      situacion: string;
      con_copia: boolean;
      con_celular: boolean;
    }>(
      `select cuenta_id, situacion, copia is not null as con_copia, celular_enviado is not null as con_celular
         from empleo.postulacion where id = $1`,
      [id],
    )
  ).rows[0];
  const mensajes = (
    await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.mensaje where postulacion_id = $1 and texto is not null",
      [id],
    )
  ).rows[0]?.n;
  const perfil = (
    await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
      [p.cuenta],
    )
  ).rows[0]?.n;
  const olvido = (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.olvido where resumen = $1",
      [resumen(p.cuenta)],
    )
  ).rows[0]?.n;
  const cuenta = (
    await db.query<{ estado: string }>("select estado from control.cuenta where id = $1", [
      p.cuenta,
    ])
  ).rows[0]?.estado;
  return { postulacion, mensajes, perfil, olvido, cuenta };
}

const OLVIDADA = { cuenta_id: null, situacion: "olvidada", con_copia: false, con_celular: false };

/** La persona pide su olvido por su puerta, como la aplicación, con eso escrito antes en la puerta. */
async function olvidar(p: Postulante, enLaPuerta?: string): Promise<string | null> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, p.cuenta]);
    if (enLaPuerta !== undefined)
      await db.query("select pg_catalog.set_config('coddvisor.puerta', $1, true)", [enLaPuerta]);
    const error = await codigoDeError(db, "select empleo.olvidar_persona(gen_random_uuid())");
    await db.exec(error === null ? "commit" : "rollback");
    return error;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Una puerta de prueba como las de verdad (dueño coddvisor_puertas_empleo), que la aplicación ejecuta. */
async function puertaDePrueba(firma: string, cuerpo: string): Promise<void> {
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(cuerpo);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(`grant execute on function ${firma} to coddvisor_app`);
}

describe("RF-TAL-16: con algo escrito en la puerta, olvidar no empieza y nada cambia", () => {
  for (const [que, enLaPuerta] of [
    ["un texto cualquiera", "cualquier cosa"],
    [
      "una puerta del negocio de otra transacción",
      "empleo.x|del_negocio|00000000-0000-0000-0000-000000000000|1:2:3|f",
    ],
  ] as const) {
    it(`RF-TAL-16: con ${que} en la puerta, olvidar da CV099 y la persona, su postulación y su conversación quedan como estaban`, async () => {
      const p = await postulante(db);
      const { id } = await hastaLaEntrevista(db, g, aviso, p);
      const antes = await loQueQueda(p, id);
      assert.strictEqual(antes.postulacion?.cuenta_id, p.cuenta, "control: la postulación es suya");
      assert.isAbove(antes.mensajes ?? 0, 0, "control: hay un mensaje suyo");

      assert.strictEqual(await olvidar(p, enLaPuerta), "CV099");
      assert.deepEqual(await loQueQueda(p, id), antes);
    });
  }

  it("RF-TAL-16: después del CV099, la persona vuelve a pedirlo y queda olvidada entera", async () => {
    const p = await postulante(db);
    const { id } = await hastaLaEntrevista(db, g, aviso, p);
    assert.strictEqual(await olvidar(p, "cualquier cosa"), "CV099");

    assert.isNull(await olvidar(p));
    const despues = await loQueQueda(p, id);
    assert.deepEqual(despues.postulacion, OLVIDADA);
    assert.strictEqual(despues.mensajes, 0, "su conversación sigue con texto");
    assert.strictEqual(despues.perfil, 0, "su perfil sigue con su cuenta");
    assert.strictEqual(despues.olvido, 1, "no se anotó el resumen de su cuenta");
  });

  it("RF-TAL-16: Rosa, integrante de A, pide su olvido después de una puerta de A que no se cerró: da CV099 y sus postulaciones a A y a B quedan como estaban", async () => {
    const t = await equipo(db);
    const b = await negocioNuevo(db);
    const avisoB = await avisoVisible(db, b, t);
    // Una puerta del negocio que abre y no cierra: un error que la base frena.
    await puertaDePrueba(
      "empleo.prueba_abrir_y_no_cerrar()",
      `create function empleo.prueba_abrir_y_no_cerrar() returns void language plpgsql
       security definer set search_path = pg_catalog, pg_temp as $$
       begin
         perform nucleo.abrir_puerta('empleo.prueba_abrir_y_no_cerrar');
       end $$`,
    );

    // Rosa postuló a A y a B, y después A la sumó a su equipo.
    const rosa = await postulante(db);
    const aA = await hastaLaEntrevista(db, g, aviso, rosa);
    const aB = await hastaLaEntrevista(db, b, avisoB, rosa);
    const membresia = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [g.negocio, membresia, rosa.cuenta],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
      [g.negocio, membresia],
    );
    const antes = [await loQueQueda(rosa, aA.id), await loQueQueda(rosa, aB.id)];

    await db.exec("begin");
    let error: string | null;
    try {
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, rosa.cuenta, g.negocio]);
      await db.query("select empleo.prueba_abrir_y_no_cerrar()");
      error = await codigoDeError(db, "select empleo.olvidar_persona(gen_random_uuid())");
    } finally {
      await db.exec("rollback");
    }
    assert.strictEqual(error, "CV099");
    assert.deepEqual([await loQueQueda(rosa, aA.id), await loQueQueda(rosa, aB.id)], antes);
  });
});

describe("RF-TAL-16: olvidar_persona_de ve todo lo de la persona, venga de donde venga la llamada", () => {
  it("RF-TAL-16: una puerta que olvida a otra cuenta, sin puerta escrita y con otra cuenta abierta, vacía todas sus postulaciones", async () => {
    // Como lo haría una puerta futura del equipo: la cuenta abierta no es la
    // de la persona, y aislamiento no le deja ver lo de ella.
    await puertaDePrueba(
      "empleo.prueba_olvidar_a(uuid)",
      `create function empleo.prueba_olvidar_a(p_cuenta uuid) returns boolean language plpgsql
       security definer set search_path = pg_catalog, pg_temp as $$
       begin
         return empleo.olvidar_persona_de(p_cuenta, false);
       end $$`,
    );
    const p = await postulante(db);
    const { id } = await hastaLaEntrevista(db, g, aviso, p);

    await enNegocio(db, g, () => db.query("select empleo.prueba_olvidar_a($1)", [p.cuenta]));
    const despues = await loQueQueda(p, id);
    assert.deepEqual(despues.postulacion, OLVIDADA);
    assert.strictEqual(despues.mensajes, 0, "su conversación sigue con texto");
  });
});
