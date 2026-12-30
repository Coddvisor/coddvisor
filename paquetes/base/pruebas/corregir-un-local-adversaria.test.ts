// Lo que encontró la revisión adversaria de R60, solicitud 1 (RF-TAL-32, RF-TAL-16, BD-17):
// el distrito de un local olvidado que volvía, el que no leía quien seguía en curso en un
// aviso cerrado, nombres que se ven iguales y lo que quedaba a la vista de más.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { copiar, listaDe, restaurar, volverAOlvidar } from "./restaurar.ts";
import {
  avisoVisible,
  direccionVerificada,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  await db.query(
    `insert into nucleo.division_territorial (pais_codigo, codigo, nombre, nombre_a_la_vista, fuente, fecha_de_la_fuente) values
       ('XA', 'XA-01', 'Distrito', 'Distrito, Provincia', 'prueba', '2026-01-01'),
       ('XA', 'XA-02', 'Comas', 'Comas, Provincia', 'prueba', '2026-01-01')`,
  );
});
afterAll(() => db.close());

const uno = async <T>(sql: string, p: unknown[] = []) =>
  Object.values((await db.query<Record<string, T>>(sql, p)).rows[0] ?? {})[0] as T;
const guardar = (
  g: Negocio,
  id: string | null,
  nombre: string,
  direccion: string,
  division: string,
) =>
  enNegocio(db, g, async () => {
    const v =
      id && (await uno<number>("select version from nucleo.establecimiento where id = $1", [id]));
    return codigoDeError(db, "select empleo.guardar_local($1, $2, $3, $4, $5, null, $6, 'UTC')", [
      crypto.randomUUID(),
      id,
      v,
      nombre,
      direccion,
      division,
    ]);
  });
const alPostular = (cuenta: string, p: string) =>
  enPersona(db, cuenta, () => uno<string | null>("select empleo.distrito_al_postular($1)", [p]));
const olvidar = async (g: Negocio) => {
  await enPersona(db, g.cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
  await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
};

describe("RF-TAL-32, RF-TAL-16: lo que halló la revisión adversaria", () => {
  it("RF-TAL-16: el distrito del local olvidado no vuelve a escribirse al publicar en uno nuevo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await olvidar(g);
    assert.isNull(await guardar(g, null, "Nuevo", "Calle 9", "XA-02"));
    const nuevo = await uno<string>(
      "select id from nucleo.establecimiento where tenant_id = $1 and estado = 'activo'",
      [g.negocio],
    );
    await enNegocio(db, g, async () => {
      await db.query(
        `select empleo.guardar_aviso(gen_random_uuid(), $1, $2, 'cocina', 'Ayudante', 'T', false,
           '[{"sueldo":"1300.00","unidad":"mes","horasPorSemana":48,"diasPorSemana":6,"personas":1}]'::jsonb,
           (select version from empleo.aviso where id = $1))`,
        [aviso, nuevo],
      );
      await db.query("select empleo.publicar_aviso(gen_random_uuid(), $1, 'borrador')", [aviso]);
    });
    assert.strictEqual(
      await uno("select distrito from empleo.aviso_publicado where id = $1", [aviso]),
      "Comas, Provincia",
    );
    const { rows } = await db.query(
      "select distrito, estado from empleo.distrito_anterior_del_aviso where aviso_publicado_id = $1 and distrito is not null",
      [aviso],
    );
    assert.deepStrictEqual(rows, []);
  });

  it("RF-TAL-32: con el aviso cerrado y en Me interesa, la persona lee el distrito que aceptó y el de ahora", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const ana = await personaConPerfil(db);
    const p = await postularComo(db, ana, aviso);
    await enNegocio(db, g, () => responder(db, p, "me_interesa"));
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso(gen_random_uuid(), $1, 'termino', 'publicado')", [
        aviso,
      ]),
    );
    assert.isNull(await guardar(g, g.local, "L", "Otra 5", "XA-02"));
    await direccionVerificada(db, g, t);
    await enNegocio(db, g, () => proponer(db, p, undefined, undefined, undefined, "en_local"));
    const cita = await enPersona(db, ana, () =>
      uno<{ distrito: string }>("select empleo.mi_entrevista($1)", [p]),
    );
    const mia = await enPersona(db, ana, () =>
      uno<{ distrito: string; situacion: string }>("select empleo.mi_postulacion($1)", [p]),
    );
    assert.strictEqual(mia.situacion, "me_interesa");
    assert.strictEqual(cita.distrito, "Comas, Provincia");
    assert.deepStrictEqual(
      [await alPostular(ana, p), mia.distrito],
      ["Distrito, Provincia", "Comas, Provincia"],
    );
  });

  for (const [caso, a, b] of [
    ["espacio que no separa", "Taller de Ana", "Taller\u00a0de\u00a0Ana"],
    ["tilde compuesta", "Jos\u00e9", "Jose\u0301"],
    ["letra que no se ve", "Tienda", "Tienda\u200d"],
  ] as const) {
    it(`RF-TAL-32: dos locales activos no se ven con el mismo nombre (${caso})`, async () => {
      const g = await negocioNuevo(db);
      assert.isNull(await guardar(g, null, a, "Calle 9", "XA-02"));
      assert.strictEqual(await guardar(g, null, b, "Calle 8", "XA-02"), "CV480");
    });
  }

  it("RF-TAL-32: por la ruta de antes (agregar_local), tampoco con una letra que no se ve", async () => {
    const g = await negocioNuevo(db);
    const sumar = (n: string) =>
      enNegocio(db, g, () =>
        codigoDeError(
          db,
          "select identidad.agregar_local(gen_random_uuid(), $1, 'C', null, 'XA-02', 'UTC')",
          [n],
        ),
      );
    assert.isNull(await sumar("Taller"));
    assert.strictEqual(await sumar("Taller\u200b"), "CV480");
  });

  it("RF-TAL-16: al volver a olvidar sin cuenta (restaurar), no quedan huella ni distritos", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, t);
    assert.isNull(await guardar(g, g.local, "L", "Otra 5", "XA-02"));
    await db.query("select identidad.olvidar_local_de($1, $2)", [g.negocio, g.local]);
    assert.strictEqual(
      await uno(
        "select count(huella)::int from empleo.operacion where tenant_id = $1 and tipo = 'guardar_local'",
        [g.negocio],
      ),
      0,
    );
    assert.strictEqual(
      await uno(
        `select count(h.distrito)::int from empleo.distrito_anterior_del_aviso h
      join control.aviso_publicado_de d on d.aviso_publicado_id = h.aviso_publicado_id where d.negocio_id = $1`,
        [g.negocio],
      ),
      0,
    );
  });

  it("BD-17, RF-TAL-16: el nombre de un local no queda en las estadísticas del índice", async () => {
    for (const _ of [1, 2]) {
      const g = await negocioNuevo(db);
      assert.isNull(await guardar(g, g.local, "Casa de Zorzalina", "C", "XA-02"));
    }
    await db.exec("analyze nucleo.establecimiento");
    const { rows } = await db.query(
      `select tablename from pg_stats where schemaname = 'nucleo'
         and (most_common_vals::text ilike '%zorzalina%' or histogram_bounds::text ilike '%zorzalina%')`,
    );
    assert.deepStrictEqual(rows, []);
    // Y el verificador lo nota si alguien lo vuelve a encender.
    const faltas = await enTransaccion(db, async () => {
      await db.exec(
        "alter index nucleo.establecimiento_nombre_unico alter column 2 set statistics -1",
      );
      return revisarCatalogo(
        async <T>(sql: string) => (await db.query<T>(sql)).rows,
        "talento-comunidad",
      );
    });
    assert.isTrue(
      faltas.some((f) => f.includes("nucleo.establecimiento_nombre_unico: es un índice")),
      faltas.join("\n"),
    );
  });

  it("RF-TAL-16, BD-18: lo olvidado no dice quién lo borró ni vuelve a tener datos, tampoco al restaurar", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    assert.isNull(await guardar(g, g.local, "L", "Otra 5", "XA-02"));
    const copia = await copiar(db);
    await olvidar(g);
    const leer = async (b: PGlite) =>
      (
        await b.query(
          "select distrito, estado, creado_por, actualizado_por from empleo.distrito_anterior_del_aviso where aviso_publicado_id = $1",
          [aviso],
        )
      ).rows;
    const vacio = [
      { distrito: null, estado: "eliminado", creado_por: null, actualizado_por: null },
    ];
    assert.deepStrictEqual(await leer(db), vacio);
    const codigo = await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_puertas_empleo");
      return codigoDeError(
        db,
        "update empleo.distrito_anterior_del_aviso set distrito = 'X', estado = 'activo' where aviso_publicado_id = $1",
        [aviso],
      );
    });
    assert.strictEqual(codigo, "CV004");
    const otra = await restaurar(copia);
    try {
      await volverAOlvidar(otra, await listaDe(db));
      assert.deepStrictEqual(await leer(otra), vacio);
    } finally {
      await otra.close();
    }
  }, 120_000);
});
