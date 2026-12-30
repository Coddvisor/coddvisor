// Lo que halló el revisor de la base en la solicitud 1 de R44 (RF-TAL-52, RF-TAL-25,
// RF-NEG-15, BD-14), y que las migraciones se aplican sobre una base que ya tiene equipo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { revisarPuertasQueDanAcceso } from "../verificador.ts";
import {
  baseMigrada,
  baseVacia,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import {
  aceptar,
  administra,
  correoNuevo,
  encender,
  falla,
  invitar,
  pasoNuevo,
  personaCon,
} from "./equipo-apoyo.ts";
import { type Equipo, enEquipo, LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
let marta: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await encender(db);
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});
const dormir = (ms = 20) => new Promise((r) => setTimeout(r, ms));
/** Una persona invitada que aceptó hace un momento. */
async function entro() {
  const correo = correoNuevo();
  const i = await invitar(db, marta, { correo });
  const quien = await personaCon(db, correo);
  await dormir();
  const lugar = await aceptar(db, quien, i);
  await dormir();
  return { ...quien, lugar };
}
const enLaLista = (cuenta: string) =>
  enEquipo(db, marta, async () => {
    const { rows } = await db.query<{
      v: { filas: { cuentaId: string; hasta: string; ultimaVez: string | null }[] };
    }>("select identidad.personas_del_equipo(null, 100) as v");
    return rows[0]?.v.filas.find((f) => f.cuentaId === cuenta);
  });

describe("la última vez", () => {
  it("RF-TAL-25: de quien salió del equipo no dice cuándo usó su app después", async () => {
    const lucia = await entro();
    await enEquipo(db, marta, () =>
      db.query("select identidad.quitar_del_equipo(gen_random_uuid(), $1)", [lucia.lugar]),
    );
    await dormir();
    // Ya fuera, da el código de su app para lo suyo (lo que anota identidad.dar_mi_segundo_paso).
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [lucia.cuenta, lucia.sesion],
    );
    const f = await enLaLista(lucia.cuenta);
    assert.isTrue(
      f?.ultimaVez == null || new Date(f.ultimaVez) <= new Date(f.hasta),
      `salió ${f?.hasta} y su última vez dice ${f?.ultimaVez}`,
    );
  });
});

describe("el aislamiento de la transacción", () => {
  for (const [que, sql] of [
    [
      "invitar",
      "select identidad.invitar_al_equipo(gen_random_uuid(), 999999, 'a@example.com', 'A', 'revisor')",
    ],
    ["quitar", "select identidad.quitar_del_equipo(gen_random_uuid(), gen_random_uuid())"],
    [
      "cambiar un rol",
      "select identidad.cambiar_rol_del_equipo(gen_random_uuid(), 999999, gen_random_uuid(), 'revisor')",
    ],
    [
      "devolver",
      "select identidad.devolver_al_equipo(gen_random_uuid(), 999999, gen_random_uuid())",
    ],
  ] as const)
    it(`RF-TAL-52: ${que} se niega en repeatable read (CV055)`, async () => {
      await db.exec("begin isolation level repeatable read; set local role coddvisor_app");
      let codigo = "hecho";
      try {
        await db.query("select portero.abrir_equipo($1, $2, $3)", [
          LLAVE,
          marta.cuenta,
          marta.sesion,
        ]);
        await db.query(sql);
      } catch (e) {
        codigo = (e as { code: string }).code;
      } finally {
        await db.exec("rollback");
      }
      assert.equal(codigo, "CV055");
    });
});

it("BD-14: las puertas de identidad no reciben columnas que ninguna usa", async () => {
  const { rows } = await db.query<{ sobra: string }>(`
    select permiso || ' ' || tabla || '.' || columna as sobra
      from (values
        ('control.invitacion_al_equipo', array['id', 'sistema', 'rol_del_equipo', 'cerrada_en', 'estado', 'version'], 'UPDATE'),
        ('control.nombre_del_equipo', array['id', 'cuenta_id', 'vigente_desde', 'estado', 'version'], 'UPDATE'),
        -- Desde T23, el trabajo que manda los correos lee qué correo es, cuántas veces se intentó y desde cuándo se puede.
        ('control.envio_de_correo', array['enviado_en', 'creado_en', 'estado', 'version'], 'SELECT'),
        ('control.envio_de_correo', array['id', 'motivo', 'invitacion_id', 'numero_de_envio', 'estado', 'version'], 'UPDATE')
      ) t (tabla, columnas, permiso), unnest(columnas) columna
     where has_column_privilege('coddvisor_puertas_identidad', tabla, columna, permiso)`);
  assert.deepStrictEqual(
    rows.map((f) => f.sobra),
    [],
  );
});

it("RF-NEG-15: si aceptar deja de mirar la app de quien invitó, el verificador lo dice", async () => {
  await enTransaccion(db, async () => {
    const { rows } = await db.query<{ d: string }>(
      "select pg_get_functiondef('identidad.aceptar_invitacion_al_equipo(uuid, text, uuid)'::regprocedure) as d",
    );
    const antes = rows[0]?.d as string;
    const sin = antes.replace(
      "not identidad.invitacion_al_equipo_da_acceso(p_invitacion)",
      "false",
    );
    assert.notEqual(sin, antes);
    await db.exec(sin);
    assert.isNotEmpty(
      await revisarPuertasQueDanAcceso(async <T>(sql: string) => (await db.query<T>(sql)).rows),
    );
  });
});

it("RF-TAL-52: a quien salió con un rol que ya no rige se le puede dar otro desde el panel", async () => {
  const correo = correoNuevo();
  const i = await invitar(db, marta, { correo, rol: "solo_cifras" });
  const lugar = await aceptar(db, await personaCon(db, correo), i);
  await dormir();
  await enEquipo(db, marta, () =>
    db.query("select identidad.quitar_del_equipo(gen_random_uuid(), $1)", [lugar]),
  );
  await db.exec(
    "update control.rol_del_equipo set estado = 'inactivo' where codigo = 'solo_cifras'",
  );
  try {
    const mover = async (sql: string, ...datos: unknown[]) => {
      const paso = await pasoNuevo(db, marta.cuenta);
      return enEquipo(db, marta, () => db.query(sql, [paso, ...datos]));
    };
    const caminos = [
      () => invitar(db, marta, { correo }),
      () => mover("select identidad.devolver_al_equipo(gen_random_uuid(), $1, $2)", lugar),
      () =>
        mover(
          "select identidad.cambiar_rol_del_equipo(gen_random_uuid(), $1, $2, 'revisor')",
          lugar,
        ),
    ];
    const como: string[] = [];
    for (const c of caminos)
      como.push(
        await falla(c()).then(
          (f) => f.codigo,
          () => "hecho",
        ),
      );
    assert.include(como, "hecho", como.join(", "));
  } finally {
    await db.exec(
      "update control.rol_del_equipo set estado = 'activo' where codigo = 'solo_cifras'",
    );
  }
});

it("pasa: de T1 a T15 se aplican, con el rol que migra, sobre una base que ya tiene equipo", async () => {
  const todas = await migracionesDe("talento-comunidad");
  const vieja = await baseVacia();
  try {
    await crearMigrador(vieja);
    const hasta = (desde: boolean) => todas.filter((m) => m.nombre >= "20270122090000" === desde);
    await aplicarMigraciones((sql) => vieja.exec(sql), hasta(false), MIGRADOR);
    await sembrarTalento(vieja);
    for (const rol of ["administrador", "revisor"])
      await vieja.query(
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
           values (gen_random_uuid(), $1, $2, now() - interval '3 years', 'talento', 'piso')`,
        [await cuentaDePrueba(vieja), rol],
      );
    const mirar = async () =>
      (
        await vieja.query(
          "select id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, origen from control.equipo_coddvisor order by id",
        )
      ).rows;
    const antes = await mirar();
    await aplicarMigraciones((sql) => vieja.exec(sql), hasta(true), MIGRADOR);
    assert.deepStrictEqual(await mirar(), antes);
  } finally {
    await vieja.close();
  }
});
