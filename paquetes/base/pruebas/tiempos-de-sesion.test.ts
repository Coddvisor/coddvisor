// Cuánto dura la sesión, como datos (RF-NEG-13; plan de «Entrar con Google»,
// «Los tiempos, como datos»). El catálogo dice, por rol, el tope total y el
// tiempo sin uso de fábrica, que es también el máximo. Una lista corta dice qué
// tiempos sin uso puede elegir la dueña para cada rol. Lo que eligió cada
// negocio va por tramos con fecha y con clave foránea a la lista: la base
// rechaza un tiempo fuera de ella o mayor que el máximo. La pausa de 15 minutos
// y el día de más, en identidad.regla. Ningún rol se nombra en el programa: los
// de aquí son los de fábrica.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const HORA = 60;
const DIA = 24 * HORA;

/** Lo que tiene el negocio, por rol: «rol minutos», en orden. */
const tiemposDe = async (g: Negocio): Promise<string[]> =>
  (
    await db.query<{ t: string }>(
      `select rol_codigo || ' ' || minutos_sin_uso as t from identidad.sesion_del_negocio
        where tenant_id = $1 and estado = 'activo' and vigente_hasta is null order by rol_codigo`,
      [g.negocio],
    )
  ).rows.map((f) => f.t);

const sembrar = (g: Negocio) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ s: boolean }>("select identidad.sembrar_tiempos_de_sesion() as s")).rows[0]
        ?.s,
  );

/** Un tramo puesto a mano, como dueña de la base: para probar lo que cuida la tabla. */
const aMano = (g: Negocio, rol: string, minutos: number) =>
  enTransaccion(db, () =>
    codigoDeError(
      db,
      "insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde) values ($1, gen_random_uuid(), $2, $3, now() + interval '1 day')",
      [g.negocio, rol, minutos],
    ),
  );

describe("RF-NEG-13: los tiempos de fábrica", () => {
  it("RF-NEG-13: dueño, encargado y contador aguantan 12 horas sin uso y 24 en total; el vendedor, 7 días y 30", async () => {
    const r = await db.query<{ t: string }>(
      `select rol_codigo || ' ' || minutos_sin_uso || ' ' || minutos_de_tope as t
         from identidad.sesion_de_rol where estado = 'activo' order by rol_codigo`,
    );
    assert.deepEqual(
      r.rows.map((f) => f.t),
      [
        `contador ${12 * HORA} ${DIA}`,
        `dueno ${12 * HORA} ${DIA}`,
        `encargado ${12 * HORA} ${DIA}`,
        `vendedor ${7 * DIA} ${30 * DIA}`,
      ],
    );
  });

  it("RF-NEG-13: la lista corta de cada rol", async () => {
    const r = await db.query<{ rol: string; minutos: number[] }>(
      `select rol_codigo as rol, array_agg(minutos order by minutos) as minutos
         from identidad.sin_uso_permitido where estado = 'activo' group by rol_codigo order by rol_codigo`,
    );
    const corta = [15, 30, HORA, 4 * HORA, 12 * HORA];
    assert.deepEqual(r.rows, [
      { rol: "contador", minutos: corta },
      { rol: "dueno", minutos: corta },
      { rol: "encargado", minutos: corta },
      { rol: "vendedor", minutos: [HORA, DIA, 7 * DIA] },
    ]);
  });

  it("RF-NEG-13: la pausa después del tope y el día de más son reglas", async () => {
    const r = await db.query<{ clave: string; valor: number }>(
      `select clave, valor from identidad.regla
        where clave in ('identidad.minutos_de_pausa_al_tope', 'identidad.minutos_de_mas_al_tope') order by clave`,
    );
    assert.deepEqual(r.rows, [
      { clave: "identidad.minutos_de_mas_al_tope", valor: DIA },
      { clave: "identidad.minutos_de_pausa_al_tope", valor: 15 },
    ]);
  });
});

describe("RF-NEG-13: lo que tiene cada negocio", () => {
  it("RF-NEG-13: sembrar le da a cada rol lo de fábrica, y sembrar dos veces no cambia nada", async () => {
    const g = await negocioNuevo(db);
    assert.isTrue(await sembrar(g));
    const una = await tiemposDe(g);
    assert.deepEqual(una, [
      `contador ${12 * HORA}`,
      `dueno ${12 * HORA}`,
      `encargado ${12 * HORA}`,
      `vendedor ${7 * DIA}`,
    ]);
    assert.isFalse(await sembrar(g));
    assert.deepEqual(await tiemposDe(g), una);
    const filas = await db.query<{ n: number }>(
      "select count(*)::int as n from identidad.sesion_del_negocio where tenant_id = $1",
      [g.negocio],
    );
    assert.equal(filas.rows[0]?.n, 4);
  });

  it("RF-NEG-13: un tiempo fuera de la lista lo rechaza la base", async () => {
    const g = await negocioNuevo(db);
    assert.equal(await aMano(g, "dueno", 45), "23503");
    assert.equal(await aMano(g, "vendedor", 30), "23503");
    assert.isNull(await aMano(g, "vendedor", HORA));
  });

  it("RF-NEG-13: uno mayor que el máximo también, aunque alguien lo sume a la lista", async () => {
    const g = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      await db.query(
        "insert into identidad.sin_uso_permitido (rol_codigo, minutos) values ('dueno', $1), ('vendedor', $2)",
        [DIA, 14 * DIA],
      );
      const fuerte = (rol: string, minutos: number) =>
        codigoDeError(
          db,
          "insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde) values ($1, gen_random_uuid(), $2, $3, now() + interval '1 day')",
          [g.negocio, rol, minutos],
        );
      assert.equal(await fuerte("dueno", DIA), "CV144");
      assert.equal(await fuerte("vendedor", 14 * DIA), "CV144");
    });
  });

  it("RF-NEG-13: dos tramos del mismo rol no se cruzan", async () => {
    const g = await negocioNuevo(db);
    await sembrar(g);
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde) values ($1, gen_random_uuid(), 'dueno', 60, now())",
          [g.negocio],
        ),
        "23P01",
      );
    });
  });

  it("RF-NEG-13: otro negocio no lo ve", async () => {
    const a = await negocioNuevo(db);
    const b = await negocioNuevo(db);
    await sembrar(a);
    await sembrar(b);
    const vistos = await enNegocio(
      db,
      a,
      async () =>
        (
          await db.query<{ t: string }>(
            "select distinct tenant_id::text as t from identidad.sesion_del_negocio",
          )
        ).rows,
    );
    assert.deepEqual(vistos, [{ t: a.negocio }]);
  });

  it("RF-NEG-13: la aplicación no escribe los tiempos: los cambia solo su puerta", async () => {
    const g = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(
          db,
          "insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde) values ($1, gen_random_uuid(), 'dueno', 60, now())",
          [g.negocio],
        ),
        "42501",
      );
    });
  });

  it("RF-NEG-13: sin un negocio abierto no se siembra", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select identidad.sembrar_tiempos_de_sesion()"),
        "CV090",
      );
    });
  });
});
