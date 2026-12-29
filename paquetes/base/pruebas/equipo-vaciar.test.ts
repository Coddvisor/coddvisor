// R44, T13, T14 y T15 (RF-TAL-52, RF-TAL-16, RNF-PRI-06): lo que la lista del
// equipo deja de guardar. Al vencer, el correo y el nombre de quien no aceptó; a
// los 2 años, quién y los nombres de antes; al olvidar a una persona, todo lo
// suyo; y al restaurar una copia, las invitaciones que esperaban.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  administra,
  altaDe,
  anotados,
  comoEsta,
  correoNuevo,
  encender,
  falla,
  invitar,
  personaCon,
  puedeNacer,
  vencer,
} from "./equipo-apoyo.ts";
import { DEL_FLUJO } from "./restaurar.ts";
import {
  type Equipo,
  enEquipo,
  enPersona,
  integrante,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let marta: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await encender(db);
  await db.exec(
    "update identidad.regla set valor = 1000 where clave = 'identidad.invitaciones_al_equipo_por_dia'",
  );
  marta = await administra(db);
});
afterAll(async () => {
  await db.close();
});

/** Una vuelta del trabajo, como lo corre su rol. Devuelve cuántas filas cambió. */
async function cuidar(lote = 1000): Promise<number> {
  await db.exec("begin; set local role coddvisor_trabajos");
  try {
    const { rows } = await db.query<{ n: number }>("select identidad.cuidar_el_equipo($1) as n", [
      lote,
    ]);
    await db.exec("commit");
    return rows[0]?.n as number;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
/** Todo lo que ya pasó, pasó hace tres años: se escribe con los sellos y los frenos apagados. */
async function haceTresAnos() {
  const conFrenos = (tabla: string, frenos: string[]) =>
    frenos.map((f) => `alter table ${tabla} enable always trigger ${f};`).join("\n");
  await db.exec(`
    alter table control.cambio_del_equipo disable trigger user;
    alter table control.invitacion_al_equipo disable trigger user;
    alter table control.nombre_del_equipo disable trigger user;
    alter table control.operacion_del_equipo disable trigger user;
    update control.cambio_del_equipo set creado_en = creado_en - interval '3 years';
    update control.invitacion_al_equipo set cerrada_en = cerrada_en - interval '3 years' where cerrada_en is not null;
    update control.nombre_del_equipo set vigente_desde = vigente_desde - interval '3 years', vigente_hasta = vigente_hasta - interval '3 years';
    update control.operacion_del_equipo set creado_en = creado_en - interval '3 years';
    ${conFrenos("control.cambio_del_equipo", ["sello", "sin_borrar", "sin_vaciar", "solo_vacia_la_persona"])}
    ${conFrenos("control.invitacion_al_equipo", ["sello", "sin_borrar", "sin_vaciar", "sigue_su_ciclo", "lo_que_cuelga"])}
    ${conFrenos("control.nombre_del_equipo", ["sello", "sin_borrar", "sin_vaciar", "solo_se_cierra"])}
    ${conFrenos("control.operacion_del_equipo", ["sin_borrar", "sin_vaciar", "solo_vacia_la_cuenta"])}
    alter table control.invitacion_al_equipo enable always trigger aceptada_con_su_lugar;`);
}
const contar = async (sql: string, datos: unknown[] = []) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from ${sql}`, datos)).rows[0]?.n;

describe("R44: el trabajo que cuida la lista", () => {
  it("RF-TAL-52, RNF-PRI-06: vence lo que ya pasó su plazo y lo vacía, también el permiso de crear la cuenta; repetirlo no cambia nada", async () => {
    const correo = correoNuevo();
    const pasada = await invitar(db, marta, { correo });
    await vencer(db, pasada.id);
    const vigente = await invitar(db, marta);
    assert.equal(await cuidar(), 1);
    assert.deepStrictEqual(await comoEsta(db, pasada.id), {
      situacion: "vencida",
      correo: null,
      nombre: null,
      numero_de_envio: 1,
      aceptada_por: null,
    });
    assert.deepInclude(await altaDe(db, pasada.id), {
      correo: `vencida:${pasada.id}`,
      estado: "inactivo",
    });
    assert.isFalse(await puedeNacer(db, correo));
    assert.equal(
      await contar(
        "control.envio_de_correo where invitacion_id = $1 and situacion <> 'sin_efecto'",
        [pasada.id],
      ),
      0,
      "su correo ya no sale",
    );
    assert.equal((await comoEsta(db, vigente.id)).situacion, "pendiente");
    assert.equal(await cuidar(), 0);
  });

  it("RF-TAL-52, RF-TAL-25: a los 2 años la anotación sigue, sin quién ni a quién, y los nombres de antes se vacían", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Lucia" });
    const lucia = await personaCon(db, correo);
    const lugar = await aceptar(db, lucia, i);
    await new Promise((r) => setTimeout(r, 5));
    const { rows } = await db.query<{ id: string }>(
      "select id from control.nombre_del_equipo where cuenta_id = $1",
      [lucia.cuenta],
    );
    await enEquipo(db, marta, () =>
      db.query("select identidad.corregir_nombre_del_equipo($1, $2, $3, 'Lucía')", [
        crypto.randomUUID(),
        lugar,
        rows[0]?.id,
      ]),
    );
    assert.equal(await cuidar(), 0, "antes de su plazo no se toca nada");
    const cuantas = await contar("control.cambio_del_equipo");
    await haceTresAnos();
    assert.isAbove(await cuidar(), 0);
    assert.equal(await contar("control.cambio_del_equipo"), cuantas, "ninguna anotación se borra");
    for (const [tabla, columnas] of [
      ["control.cambio_del_equipo", ["actor_id", "cuenta_id"]],
      ["control.operacion_del_equipo", ["cuenta_id"]],
    ] as const)
      for (const c of columnas)
        assert.equal(await contar(`${tabla} where ${c} is not null`), 0, `${tabla}.${c}`);
    assert.equal(
      await contar(
        "control.invitacion_al_equipo where situacion <> 'pendiente' and (invitada_por is not null or aceptada_por is not null)",
      ),
      0,
    );
    const nombres = await db.query(
      "select nombre from control.nombre_del_equipo where cuenta_id = $1 order by vigente_desde",
      [lucia.cuenta],
    );
    assert.deepStrictEqual(
      nombres.rows,
      [{ nombre: null }, { nombre: "Lucía" }],
      "el de hoy sigue",
    );
    assert.equal(await cuidar(), 0, "repetirla no cambia nada");
  });

  it("RNF-PRI-06: el último nombre de quien salió del equipo también se vacía, a los 2 años de salir y no antes", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo, nombre: "Zoila" });
    const zoila = await personaCon(db, correo);
    const lugar = await aceptar(db, zoila, i);
    const nombre = async () =>
      (
        await db.query<{ n: string | null }>(
          "select nombre as n from control.nombre_del_equipo where cuenta_id = $1",
          [zoila.cuenta],
        )
      ).rows[0]?.n;
    const salioHace = async (cuanto: string) => {
      await db.exec("alter table control.equipo_coddvisor disable trigger user");
      await db.query(
        "update control.equipo_coddvisor set vigente_desde = now() - interval '4 years', vigente_hasta = now() - $2::interval where id = $1",
        [lugar, cuanto],
      );
      await db.exec("alter table control.equipo_coddvisor enable trigger user");
    };
    await salioHace("23 months");
    await cuidar();
    assert.equal(await nombre(), "Zoila");
    await salioHace("25 months");
    await cuidar();
    assert.isNull(await nombre());
  });

  it("RF-TAL-52: va por lotes, y lo que otro tiene trabado queda para la próxima vuelta", async () => {
    for (let n = 0; n < 3; n++) await vencer(db, (await invitar(db, marta)).id);
    assert.equal(await cuidar(2), 2);
    assert.equal(await cuidar(2), 1);
    for (const lote of [0, 1001])
      assert.equal((await falla(cuidar(lote))).codigo, "22023", String(lote));
  });

  it("RF-TAL-52: la aplicación no lo corre", async () => {
    const codigo = await enPersona(db, marta.cuenta, () =>
      codigoDeError(db, "select identidad.cuidar_el_equipo(1)"),
    );
    assert.equal(codigo, "42501");
  });
});

describe("R44, RF-TAL-16: olvidar a una persona", () => {
  /** Las columnas de texto de la base donde quedó escrito algo de eso. */
  async function dondeQueda(que: string[]): Promise<string[]> {
    const { rows } = await db.query<{ s: string; t: string; c: string }>(
      `select n.nspname as s, c.relname as t, a.attname as c
         from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
          and a.atttypid in ('text'::regtype, 'jsonb'::regtype)
          and n.nspname in ('control', 'identidad', 'empleo', 'nucleo')`,
    );
    const quedan: string[] = [];
    for (const { s, t, c } of rows)
      if (
        await contar(
          `"${s}"."${t}" where exists (select 1 from unnest($1::text[]) q where strpos("${c}"::text, q) > 0)`,
          [que],
        )
      )
        quedan.push(`${s}.${t}.${c}`);
    return quedan;
  }
  const olvidar = (cuenta: string) =>
    enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
  const salir = (cuenta: string) =>
    db.query(
      "update control.equipo_coddvisor set vigente_hasta = clock_timestamp() where cuenta_id = $1 and vigente_hasta is null",
      [cuenta],
    );

  it("RF-TAL-16, RF-TAL-52: quien ya salió del equipo se olvida entera: ni su nombre aquí ni el de antes quedan", async () => {
    const correo = correoNuevo();
    const primero = `Nombre${crypto.randomUUID()}`;
    const segundo = `Nombre${crypto.randomUUID()}`;
    const i = await invitar(db, marta, { correo, nombre: primero });
    const lucia = await personaCon(db, correo);
    const lugar = await aceptar(db, lucia, i);
    await new Promise((r) => setTimeout(r, 5));
    const { rows } = await db.query<{ id: string }>(
      "select id from control.nombre_del_equipo where cuenta_id = $1",
      [lucia.cuenta],
    );
    await enEquipo(db, marta, () =>
      db.query("select identidad.corregir_nombre_del_equipo($1, $2, $3, $4)", [
        crypto.randomUUID(),
        lugar,
        rows[0]?.id,
        segundo,
      ]),
    );
    assert.equal(
      (await falla(olvidar(lucia.cuenta))).codigo,
      "CV072",
      "mientras es del equipo, no",
    );
    assert.sameMembers(await dondeQueda([primero, segundo]), ["control.nombre_del_equipo.nombre"]);
    await salir(lucia.cuenta);
    await olvidar(lucia.cuenta);
    assert.deepStrictEqual(await dondeQueda([correo, primero, segundo]), []);
    assert.isAbove((await anotados(db, "cuenta_id", lucia.cuenta)).length, 0, "lo anotado sigue");
  });

  it("RF-TAL-16, RF-TAL-52: la invitación que esperaba a su correo se cierra y se vacía, con su permiso", async () => {
    const correo = correoNuevo();
    const nombre = `Nombre${crypto.randomUUID()}`;
    const persona = await personaCon(db, correo);
    const i = await invitar(db, marta, { correo, nombre });
    await olvidar(persona.cuenta);
    assert.deepInclude(await comoEsta(db, i.id), {
      situacion: "vencida",
      correo: null,
      nombre: null,
    });
    assert.isFalse(await puedeNacer(db, correo));
    assert.deepStrictEqual(await dondeQueda([correo, nombre]), []);
  });

  it("RF-TAL-16: a quien es integrante de un negocio y conserva su cuenta también se le vacía lo del equipo", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await integrante(db, g, "vendedor");
    const { rows } = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [cuenta],
    );
    const nombre = `Nombre${crypto.randomUUID()}`;
    const i = await invitar(db, marta, { correo: rows[0]?.correo as string, nombre });
    await db.query(
      "insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde) values (gen_random_uuid(), $1, $2, now())",
      [cuenta, nombre],
    );
    await olvidar(cuenta);
    assert.deepStrictEqual(await dondeQueda([nombre]), []);
    assert.equal((await comoEsta(db, i.id)).situacion, "vencida");
    const sigue = await db.query("select correo from control.cuenta where id = $1", [cuenta]);
    assert.deepStrictEqual(sigue.rows, rows, "su cuenta sigue");
  });
});

describe("R44, RF-TAL-16: al restaurar una copia", () => {
  it("RF-TAL-52, RF-TAL-16: las que esperaban en la copia quedan canceladas, su enlace no sirve y ningún correo sale", async () => {
    const correo = correoNuevo();
    const i = await invitar(db, marta, { correo });
    const lucia = await personaCon(db, correo);
    const otra = await invitar(db, marta);
    // Como la corre el flujo de restaurar: con su rol, sin ninguna cuenta abierta.
    const cancelar = async () => {
      await db.exec(`begin; set local role ${DEL_FLUJO}`);
      const { rows } = await db.query<{ n: number }>(
        "select identidad.cancelar_invitaciones_al_equipo() as n",
      );
      await db.exec("commit");
      return rows[0]?.n;
    };
    assert.isAtLeast((await cancelar()) as number, 2);
    assert.equal(await contar("control.invitacion_al_equipo where situacion = 'pendiente'"), 0);
    assert.equal(await contar("control.envio_de_correo where situacion = 'pendiente'"), 0);
    assert.deepStrictEqual(await falla(aceptar(db, lucia, i)), {
      codigo: "CV467",
      detalle: "cancelada",
    });
    assert.equal((await altaDe(db, otra.id))?.correo, `cancelada:${otra.id}`);
    assert.deepInclude((await anotados(db, "invitacion_id", i.id)).at(-1), {
      tipo: "invitacion_cancelada",
      origen: "flujo",
      actor_id: null,
      cuenta_id: null,
    });
    assert.equal(await cancelar(), 0, "repetirla no cambia nada");
  });

  it("RF-TAL-52: ni la aplicación, ni los trabajos, ni las puertas la llaman: solo el flujo", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_trabajos", "coddvisor_puertas_empleo"])
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        assert.equal(
          await codigoDeError(db, "select identidad.cancelar_invitaciones_al_equipo()"),
          "42501",
          rol,
        );
      });
  });
});
