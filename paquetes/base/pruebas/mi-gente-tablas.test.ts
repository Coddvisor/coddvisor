// RF-TAL-64 (R57, T1 y T2): lo que la base no deja pasar en Mi gente, venga de la
// puerta que venga: un nombre sin permiso, preguntar dos veces por una postulación,
// volver a la lista por la misma fila o llamar a quien ya salió.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import { aceptarla, comoEsta, guardarEnMiGente, llamar, NOMBRE, preguntar } from "./mi-gente.ts";
import {
  avisoVisible,
  type Caso,
  type Equipo,
  enPersona,
  equipo,
  postulacionCon,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let c: Caso;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  c = await postulacionCon(db, t, "para_la_proxima");
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-64: la base cuida la lista de Mi gente", () => {
  it("RF-TAL-64, RF-TAL-10: no hay un nombre sin el permiso aceptado, ni una aceptación a medias", async () => {
    await enTransaccion(db, async () => {
      const id = await preguntar(db, c);
      assert.deepInclude(await comoEsta(db, id), { situacion: "preguntada", nombre: null });
      for (const cambio of [
        "nombre = 'Rosa'",
        "puesto = null",
        "situacion = 'guardada', nombre = 'Rosa'",
        "situacion = 'guardada', nombre = 'Rosa', aceptada_en = now(), vence_en = now() + interval '1 year'",
        "situacion = 'guardada', permiso_numero = 1, aceptada_en = now(), vence_en = now() + interval '1 year'",
        "situacion = 'fuera'",
      ])
        assert.strictEqual(
          await codigoDeError(db, `update empleo.mi_gente set ${cambio} where id = $1`, [id]),
          "23514",
          cambio,
        );
      await aceptarla(db, id);
      assert.deepInclude(await comoEsta(db, id), { situacion: "guardada", nombre: NOMBRE });
    });
  });

  it("RF-TAL-64: una sola pregunta por postulación, también cuando ya terminó, y una persona una vez en cada lista", async () => {
    await enTransaccion(db, async () => {
      const id = await preguntar(db, c);
      const otra = () =>
        codigoDeError(
          db,
          `insert into empleo.mi_gente (id, postulacion_id, establecimiento_id, puesto, origen, preguntada_en, responder_hasta)
             values (nucleo.uuid_nuevo(), $1, $2, 'Otro', 'para_la_proxima', now(), now() + interval '1 day')`,
          [c.id, c.g.local],
        );
      assert.strictEqual(await otra(), "23505");
      await db.query(
        "update empleo.mi_gente set situacion = 'fuera', puesto = null, terminada_en = now(), estado = 'eliminado' where id = $1",
        [id],
      );
      assert.strictEqual(await otra(), "23505");
    });
    // La misma persona, por otra postulación al mismo local.
    const segundo = await avisoVisible(db, c.g, t);
    const suya = await postularComo(db, c.cuenta, segundo);
    await enTransaccion(db, async () => {
      await preguntar(db, c);
      assert.strictEqual(
        await codigoDeError(
          db,
          `insert into empleo.mi_gente (id, postulacion_id, establecimiento_id, puesto, origen, preguntada_en, responder_hasta)
             values (nucleo.uuid_nuevo(), $1, $2, 'Otro', 'para_la_proxima', now(), now() + interval '1 day')`,
          [suya, c.g.local],
        ),
        "23505",
      );
    });
  });

  it("RF-TAL-64: quien salió no vuelve por la misma fila, y lo preguntado no cambia", async () => {
    await enTransaccion(db, async () => {
      const id = await guardarEnMiGente(db, c);
      for (const cambio of [
        "puesto = 'Otro'",
        "nombre = 'Otra'",
        "responder_hasta = now() + interval '90 days'",
        "establecimiento_id = gen_random_uuid()",
        "situacion = 'preguntada', nombre = null, permiso_numero = null, aceptada_en = null, vence_en = null",
      ])
        assert.strictEqual(
          await codigoDeError(db, `update empleo.mi_gente set ${cambio} where id = $1`, [id]),
          "CV001",
          cambio,
        );
      await db.query(
        "update empleo.mi_gente set situacion = 'fuera', nombre = null, puesto = null, terminada_en = now(), estado = 'eliminado' where id = $1",
        [id],
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          "update empleo.mi_gente set situacion = 'guardada', nombre = 'Rosa', puesto = 'Ayudante de cocina', terminada_en = null, estado = 'activo' where id = $1",
          [id],
        ),
        "CV001",
      );
    });
  });

  it("RF-TAL-64: se invita una vez a cada aviso, y nunca a quien no está", async () => {
    await enTransaccion(db, async () => {
      const id = await preguntar(db, c);
      const invitar = (aviso: string) =>
        codigoDeError(
          db,
          "insert into empleo.llamado (id, mi_gente_id, aviso_publicado_id, llamada_en) values (nucleo.uuid_nuevo(), $1, $2, now())",
          [id, aviso],
        );
      assert.strictEqual(await invitar(c.aviso), "23514", "todavía no aceptó");
      await aceptarla(db, id);
      await llamar(db, id, c.aviso);
      assert.strictEqual(await invitar(c.aviso), "23505");
    });
  });

  it("RF-TAL-64: los plazos y el máximo son datos: cero o un número enorme se rechazan", async () => {
    await enTransaccion(db, async () => {
      const { rows } = await db.query<{ clave: string; valor: number }>(
        "select clave, valor from empleo.politica where clave like '%mi_gente' order by clave",
      );
      assert.deepStrictEqual(Object.fromEntries(rows.map((f) => [f.clave, f.valor])), {
        "talento.dias_para_renovar_mi_gente": 30,
        "talento.dias_para_responder_mi_gente": 30,
        "talento.maximo_en_mi_gente": 30,
        "talento.meses_en_mi_gente": 12,
      });
      for (const { clave } of rows)
        for (const valor of [0, 1001])
          assert.strictEqual(
            await codigoDeError(
              db,
              "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', $1, '2027-01-01', $2, 'prueba')",
              [clave, valor],
            ),
            "23514",
            `${clave} ${valor}`,
          );
    });
  });

  it("RF-TAL-64: una versión del permiso no se edita ni se borra", async () => {
    await enTransaccion(db, async () => {
      for (const orden of [
        "update empleo.permiso_de_mi_gente set clave_de_texto = 'talento.otra' where numero = 1",
        "delete from empleo.permiso_de_mi_gente",
      ])
        assert.isNotNull(await codigoDeError(db, orden), orden);
    });
  });

  it("RF-TAL-64, RNF-SEG-01: la persona ve lo suyo; otra, nada; y la aplicación no escribe", async () => {
    const id = await guardarEnMiGente(db, c);
    await llamar(db, id, c.aviso);
    const otra = await postulacionCon(db, t, null);
    const cuantas = (cuenta: string) =>
      enPersona(
        db,
        cuenta,
        async () =>
          (
            await db.query<{ n: number }>(
              "select (select count(*) from empleo.mi_gente)::int + (select count(*) from empleo.llamado)::int as n",
            )
          ).rows[0]?.n,
      );
    assert.strictEqual(await cuantas(c.cuenta), 2);
    assert.strictEqual(await cuantas(otra.cuenta), 0);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const tabla of ["mi_gente", "llamado"])
        assert.strictEqual(
          await codigoDeError(db, `update empleo.${tabla} set estado = 'eliminado'`),
          "42501",
          tabla,
        );
    });
  });
});
