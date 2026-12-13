// BD-14 y RNF-SEG-01: detrás de una puerta, el rol de su área no ve lo que no
// debe. Vienen de la revisión adversaria de R10 (solicitud 2).
//
// Las dos primeras son puertas como las de verdad, con coddvisor_puertas_empleo
// de dueño por nucleo.preparar_puerta, que olvidan el filtro por negocio; el
// barrido de salida busca lo de B con A abierto. La tercera mide lo que cada
// rol de puertas puede leer de las cuentas y las sesiones, que no tienen
// seguridad por fila, contra lo que sus puertas leen de verdad.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { BARRIDO, type DosNegocios, dosNegocios, fugasDeB, funcionesDeLaApp } from "./salida.ts";
import { type Equipo, equipo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let t: Equipo;
let r: DosNegocios;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  r = await dosNegocios(db, t);
}, 120_000);
afterAll(async () => {
  await db.close();
});

/** Crea la puerta como quien migra, le pone su dueño con preparar_puerta, la da a la app, barre con A abierto y la quita. */
async function barrerPuerta(ddl: string, firma: string): Promise<string[]> {
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(ddl);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(`grant execute on function ${firma} to coddvisor_app`);
  try {
    const dueno = await db.query<{ d: string }>(
      "select pg_catalog.pg_get_userbyid(proowner) as d from pg_catalog.pg_proc where oid = $1::regprocedure",
      [firma],
    );
    assert.strictEqual(dueno.rows[0]?.d, "coddvisor_puertas_empleo");
    const nombre = firma.slice(0, firma.indexOf("("));
    const firmas = (await funcionesDeLaApp(db)).filter((f) => f.funcion === nombre);
    assert.lengthOf(firmas, 1, "el barrido no ve la puerta de prueba");
    const { fugas, respondieron } = await fugasDeB(db, r, { tipo: "negocio", g: r.a }, firmas);
    assert.isTrue(respondieron.has(nombre) || fugas.length > 0, "la puerta de prueba no se llamó");
    return fugas;
  } finally {
    await db.exec(`drop function if exists ${firma}`);
  }
}

describe("BD-14: la seguridad por fila detrás de una puerta de empleo que olvida el filtro por negocio", () => {
  // Era un hueco conocido hasta R11 de Talento: la puerta firmada no llevaba
  // el negocio. Desde R11, la puerta del negocio ve solo las filas de su
  // negocio, y el filtro de cada puerta es la primera barrera, no la única.
  it(
    "BD-14: una puerta del negocio que abre la puerta firmada (como las 9 puertas del negocio que leen postulaciones) y olvida el filtro no deja ver a la postulante de B",
    async () => {
      const fugas = await barrerPuerta(
        `create function empleo.fuga_abierta(p_id uuid) returns text language plpgsql security definer
         set search_path = pg_catalog, pg_temp as $$
         declare v text;
         begin
           perform nucleo.abrir_puerta('empleo.fuga_abierta');
           select po.copia ->> 'nombre' into v from empleo.postulacion po where po.id = p_id;
           perform nucleo.cerrar_puerta();
           return v;
         end $$`,
        "empleo.fuga_abierta(uuid)",
      );
      assert.deepEqual(fugas, []);
    },
    BARRIDO,
  );

  // control.cuenta no tiene seguridad por fila: lo que la cuida es que el rol
  // de empleo lee de ella solo id y estado.
  it("BD-14: una puerta de empleo que olvida el filtro no lee los nombres del equipo de B por el índice de membresías: no tiene permiso sobre el nombre", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`set local role ${MIGRADOR}`);
      await db.exec(
        `create function empleo.fuga_equipo(p_negocio uuid) returns setof text language sql security definer
         set search_path = pg_catalog, pg_temp as $$
         select c.nombre from control.membresia_de_cuenta m
           join control.cuenta c on c.id = m.cuenta_id where m.negocio_id = p_negocio
         $$`,
      );
      await db.query("select nucleo.preparar_puerta($1::regprocedure)", [
        "empleo.fuga_equipo(uuid)",
      ]);
      await db.exec("reset role");
      assert.strictEqual(
        await codigoDeError(db, "select empleo.fuga_equipo($1)", [r.b.negocio]),
        "42501",
      );
    });
  });
});

describe("BD-14: un rol de puertas no lee datos personales que sus puertas no leen", () => {
  it("BD-14: puertas_empleo y puertas_nucleo leen de control.cuenta solo id, estado y situacion; nadie de puertas lee el agente ni el token de una sesión si sus puertas no lo leen", async () => {
    // Lo que leen de verdad (foto): empleo.trabar_persona_viva lee c.id y c.estado;
    // portero.abrir_* lee c.id, c.estado y c.situacion; portero.abrir_equipo lee
    // s.id, s.cuenta_id, s.estado, s.vence_en; las puertas de identidad leen de
    // control.sesion id, cuenta_id, estado, creado_en, actualizado_en y agente
    // (olvidar_cuenta lo vacía «where agente is not null»), nunca token_resumido.
    const r2 = await db.query<{ rol: string; columna: string }>(
      `select x.rol, x.tabla || '.' || x.columna as columna
         from (values
           ('coddvisor_puertas_empleo', 'control.cuenta', 'nombre'),
           ('coddvisor_puertas_empleo', 'control.cuenta', 'correo'),
           ('coddvisor_puertas_empleo', 'control.cuenta', 'imagen'),
           ('coddvisor_puertas_nucleo', 'control.cuenta', 'nombre'),
           ('coddvisor_puertas_nucleo', 'control.cuenta', 'correo'),
           ('coddvisor_puertas_nucleo', 'control.cuenta', 'imagen'),
           ('coddvisor_puertas_nucleo', 'control.sesion', 'agente'),
           ('coddvisor_puertas_nucleo', 'control.sesion', 'token_resumido'),
           ('coddvisor_puertas_identidad', 'control.sesion', 'token_resumido')
         ) as x(rol, tabla, columna)
        where pg_catalog.has_column_privilege(x.rol, x.tabla, x.columna, 'select')
        order by 1, 2`,
    );
    assert.deepEqual(r2.rows, []);
  });

  it("BD-14: solo el rol de empleo pregunta por la puerta firmada: la usan solo las tablas de la persona, y la pregunta de antes de R11 ya no existe", async () => {
    const r3 = await db.query<{ rol: string }>(
      `select distinct r.rolname as rol from pg_catalog.pg_roles r
         cross join (values ('nucleo.puerta_sin_negocio()'), ('nucleo.negocio_de_la_puerta()')) as f(firma)
        where r.rolname like 'coddvisor\\_puertas\\_%' and r.rolname <> 'coddvisor_puertas_nucleo'
          and pg_catalog.has_function_privilege(r.oid, f.firma, 'execute')
        order by 1`,
    );
    assert.deepEqual(
      r3.rows.map((x) => x.rol),
      ["coddvisor_puertas_empleo"],
    );
    const vieja = await db.query<{ f: string | null }>(
      "select pg_catalog.to_regprocedure('nucleo.puerta_abierta()')::text as f",
    );
    assert.isNull(vieja.rows[0]?.f, "nucleo.puerta_abierta() sigue en la base");
  });
});
