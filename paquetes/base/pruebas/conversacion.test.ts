// La conversación (RF-TAL-13). Se abre desde Me interesa: antes nadie
// escribe. No hay búsqueda sobre los mensajes (ningún índice ni parámetro
// sobre el texto), cada lado tiene un tope de mensajes por día, y solo la
// persona y ese negocio la leen.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it, vi } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  type Caso,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

const escribeNegocio = (c: Caso, texto: string, g = c.g) =>
  enNegocio(db, g, () =>
    codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [
      crypto.randomUUID(),
      c.id,
      texto,
    ]),
  );

const escribePersona = (c: Caso, texto: string, cuenta = c.cuenta) =>
  enPersona(db, cuenta, () =>
    codigoDeError(db, "select empleo.escribir_mi_mensaje($1, $2, $3)", [
      crypto.randomUUID(),
      c.id,
      texto,
    ]),
  );

const delNegocio = (c: Caso) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ quien: string; texto: string }>(
          "select quien, texto from empleo.mensajes_del_negocio($1, null, null)",
          [c.id],
        )
      ).rows,
  );

const deLaPersona = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{ quien: string; texto: string }>(
          "select quien, texto from empleo.mis_mensajes($1, null, null)",
          [c.id],
        )
      ).rows,
  );

describe("RF-TAL-13: la conversación", () => {
  it("RF-TAL-13: sin Me interesa nadie escribe (CV074): enviada, Para la próxima, Esta vez no y retirada", async () => {
    for (const toque of [null, "para_la_proxima", "esta_vez_no"]) {
      const c = await postulacionCon(db, t, toque);
      assert.strictEqual(await escribeNegocio(c, "Hola"), "CV074", `negocio, ${toque}`);
      assert.strictEqual(await escribePersona(c, "Hola"), "CV074", `persona, ${toque}`);
    }
    const r = await postulacionCon(db, t);
    await enPersona(db, r.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), r.id],
      ),
    );
    assert.strictEqual(await escribePersona(r, "Hola"), "CV074", "persona, retirada");
    assert.notStrictEqual(await escribeNegocio(r, "Hola"), null, "negocio, retirada");
  });

  it("RF-TAL-13: desde Me interesa escriben los dos, y los dos leen la misma conversación en orden", async () => {
    const c = await postulacionCon(db, t);
    assert.isNull(await escribeNegocio(c, "¿Puede venir el lunes?"));
    assert.isNull(await escribePersona(c, "Sí, puedo."));
    const esperado = [
      { quien: "negocio", texto: "¿Puede venir el lunes?" },
      { quien: "persona", texto: "Sí, puedo." },
    ];
    assert.deepStrictEqual(await delNegocio(c), esperado);
    assert.deepStrictEqual(await deLaPersona(c), esperado);
  });

  it("RF-TAL-13: un mensaje vacío o de más de 1000 caracteres se rechaza (22023)", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await escribePersona(c, "   "), "22023");
    assert.strictEqual(await escribeNegocio(c, "x".repeat(1001)), "22023");
  });

  it("RF-TAL-13: no hay búsqueda: ningún índice toca el texto y ninguna puerta lo filtra", async () => {
    const indices = await db.query<{ def: string }>(
      "select pg_get_indexdef(i.indexrelid) as def from pg_index i where i.indrelid = 'empleo.mensaje'::regclass",
    );
    assert.isNotEmpty(indices.rows);
    for (const f of indices.rows) assert.notMatch(f.def, /texto/, f.def);
    const lectores = await db.query<{ nombre: string; args: string }>(
      `select p.proname as nombre, pg_get_function_arguments(p.oid) as args
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'empleo' and p.proname in ('mensajes_del_negocio', 'mis_mensajes')`,
    );
    assert.strictEqual(lectores.rows.length, 2);
    for (const f of lectores.rows) assert.notMatch(f.args, /texto|buscar|filtro/, f.nombre);
    const texto = await db.query<{ estadisticas: number; comentario: string }>(
      `select a.attstattarget as estadisticas, col_description(a.attrelid, a.attnum) as comentario
         from pg_attribute a where a.attrelid = 'empleo.mensaje'::regclass and a.attname = 'texto'`,
    );
    assert.strictEqual(texto.rows[0]?.estadisticas, 0);
    assert.match(texto.rows[0]?.comentario ?? "", /^\[personal\]/);
  });

  it("RF-TAL-13: cada lado tiene un tope de mensajes por día (CV078)", async () => {
    const c = await postulacionCon(db, t);
    // El tope que rige hoy en el país del local, el mismo que lee la base.
    const tope = (
      await db.query<{ v: number | null }>(
        "select empleo.politica_de_hoy('PE', 'talento.mensajes_por_dia') as v",
      )
    ).rows[0]?.v;
    if (!tope) throw new Error("la política talento.mensajes_por_dia no rige hoy en PE");
    assert.isAbove(tope, 0);
    await enPersona(db, c.cuenta, async () => {
      for (let i = 0; i < tope; i++)
        await db.query("select empleo.escribir_mi_mensaje($1, $2, $3)", [
          crypto.randomUUID(),
          c.id,
          `m${i}`,
        ]);
    });
    assert.strictEqual(await escribePersona(c, "uno más"), "CV078");
    assert.isNull(await escribeNegocio(c, "El negocio sigue pudiendo escribir"));
  });

  it("RF-TAL-13: el tope es del día del local: a las 23:30 de Lima sigue frenando lo escrito en la tarde, y pasada la medianoche de Lima se libera (CV078)", async () => {
    // El reloj de la base es el de esta prueba (PGlite lee la fecha del
    // proceso): se fija en un día de 2030 para que las horas sean exactas. El
    // local de esta prueba se pasa a Lima, 5 horas detrás de UTC todo el año.
    const c = await postulacionCon(db, t);
    await db.query("update nucleo.establecimiento set zona_horaria = $1 where tenant_id = $2", [
      "America/Lima",
      c.g.negocio,
    ]);
    // El tope que rige hoy en el país del local, el mismo que lee la base.
    const tope = (
      await db.query<{ v: number | null }>(
        "select empleo.politica_de_hoy('PE', 'talento.mensajes_por_dia') as v",
      )
    ).rows[0]?.v;
    if (!tope) throw new Error("la política talento.mensajes_por_dia no rige hoy en PE");
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      // 6 de la tarde en Lima del 10 de marzo (23:00 UTC): la persona llena su día.
      vi.setSystemTime(new Date("2030-03-10T23:00:00Z"));
      await enPersona(db, c.cuenta, async () => {
        for (let i = 0; i < tope; i++)
          await db.query("select empleo.escribir_mi_mensaje($1, $2, $3)", [
            crypto.randomUUID(),
            c.id,
            `m${i}`,
          ]);
      });
      // 11:30 de la noche en Lima (04:30 UTC del 11): en UTC ya es otro día, en Lima no.
      // Un tope que contara el día de UTC dejaría escribir aquí.
      vi.setSystemTime(new Date("2030-03-11T04:30:00Z"));
      assert.strictEqual(await escribePersona(c, "a las 23:30"), "CV078");
      // Un segundo antes de la medianoche de Lima (04:59:59 UTC) sigue frenando.
      vi.setSystemTime(new Date("2030-03-11T04:59:59Z"));
      assert.strictEqual(await escribePersona(c, "23:59:59"), "CV078");
      // El otro lado tiene su propia cuenta: el negocio escribe aunque la persona esté frenada.
      assert.isNull(await escribeNegocio(c, "El negocio sigue pudiendo escribir"));
      // A la medianoche de Lima (05:00:00 UTC) empieza el día: se libera.
      vi.setSystemTime(new Date("2030-03-11T05:00:00Z"));
      assert.isNull(await escribePersona(c, "pasada la medianoche"));
      // Y vuelve a contar desde cero: el mensaje de la madrugada es el primero de su día.
      const hoy = (
        await db.query<{ n: number }>(
          "select count(*)::int as n from empleo.mensaje where postulacion_id = $1 and quien = 'persona' and escrito_en >= empleo.inicio_de_hoy('America/Lima')",
          [c.id],
        )
      ).rows[0]?.n;
      assert.strictEqual(hoy, 1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("RF-TAL-13: repetir el mismo op_id no escribe dos veces", async () => {
    const c = await postulacionCon(db, t);
    const op = crypto.randomUUID();
    const una = (sql: string) =>
      db.query<{ id: string }>(sql, [op, c.id, "Hola"]).then((r) => r.rows[0]?.id);
    const a = await enPersona(db, c.cuenta, () =>
      una("select empleo.escribir_mi_mensaje($1, $2, $3) as id"),
    );
    const b = await enPersona(db, c.cuenta, () =>
      una("select empleo.escribir_mi_mensaje($1, $2, $3) as id"),
    );
    assert.strictEqual(a, b);
    assert.strictEqual((await deLaPersona(c)).length, 1);
  });

  it("RF-TAL-13: otro negocio y otra persona no leen ni escriben la conversación", async () => {
    const c = await postulacionCon(db, t);
    await escribeNegocio(c, "Hola");
    const otro = await postulacionCon(db, t);
    const leeOtroNegocio = await enNegocio(db, otro.g, () =>
      codigoDeError(db, "select * from empleo.mensajes_del_negocio($1, null, null)", [c.id]),
    );
    assert.strictEqual(leeOtroNegocio, "CV064");
    assert.strictEqual(await escribeNegocio(c, "Hola", otro.g), "CV064");
    const leeOtraPersona = await enPersona(db, otro.cuenta, () =>
      codigoDeError(db, "select * from empleo.mis_mensajes($1, null, null)", [c.id]),
    );
    assert.strictEqual(leeOtraPersona, "CV043");
    assert.strictEqual(await escribePersona(c, "Hola", otro.cuenta), "CV043");
    // Ni leyendo la tabla directo, como la aplicación.
    const directo = await enPersona(
      db,
      otro.cuenta,
      async () =>
        (
          await db.query<{ n: number }>(
            "select count(*)::int as n from empleo.mensaje where postulacion_id = $1",
            [c.id],
          )
        ).rows[0]?.n,
    );
    assert.strictEqual(directo, 0);
  });

  it("RF-TAL-13: retirar la postulación vacía sus mensajes", async () => {
    const c = await postulacionCon(db, t);
    assert.isNull(await escribeNegocio(c, "¿Puede venir el lunes?"));
    assert.isNull(await escribePersona(c, "Sí, puedo."));
    const otra = await postulacionCon(db, t);
    assert.isNull(await escribePersona(otra, "Esta conversación sigue"));
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), c.id],
      ),
    );
    const filas = await db.query<{ texto: string | null; olvidado: boolean; estado: string }>(
      "select texto, olvidado_en is not null as olvidado, estado from empleo.mensaje where postulacion_id = $1",
      [c.id],
    );
    assert.strictEqual(filas.rows.length, 2, "los mensajes no se borran: se vacían");
    for (const f of filas.rows)
      assert.deepStrictEqual(f, { texto: null, olvidado: true, estado: "eliminado" });
    const sigue = await db.query<{ texto: string | null }>(
      "select texto from empleo.mensaje where postulacion_id = $1",
      [otra.id],
    );
    assert.deepStrictEqual(sigue.rows, [{ texto: "Esta conversación sigue" }]);
  });

  it("RF-TAL-13: la lectura del negocio queda anotada una vez por día, sin gastar lecturas", async () => {
    const c = await postulacionCon(db, t);
    await escribePersona(c, "Hola");
    await delNegocio(c);
    await delNegocio(c);
    const r = await db.query<{ n: number; gasta: boolean }>(
      `select count(*)::int as n, bool_or(usa_cupo) as gasta from control.postulacion_vista
        where negocio_id = $1 and postulacion_id = $2 and puerta = 'conversacion'`,
      [c.g.negocio, c.id],
    );
    assert.deepStrictEqual(r.rows[0], { n: 1, gasta: false });
  });
});
