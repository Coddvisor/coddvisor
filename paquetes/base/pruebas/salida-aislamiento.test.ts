// Prueba de salida de la ola 5 (07, «Cómo se prueba»): dos negocios no ven
// nada del otro ni a quien no les postuló. Con el negocio A abierto, y B con
// todo lo que el recorrido le deja (avisos, postulaciones leídas, entrevista,
// conversación, celular visto, invitación, integrante y reporte), ninguna
// tabla que la aplicación lee y ninguna función que puede ejecutar entrega
// algo de B ni de una persona que no le postuló a A, ni en su respuesta ni en
// el texto de un error, y ninguna llamada cambia lo de B, aunque no devuelva
// nada. Lo mismo con personas que le postularon a A abiertas. Cada función
// responde sin error en algún contexto del barrido, o dice por qué no. Las
// tablas y las funciones salen del catálogo de la base: una nueva entra sola.
// Que el barrido sabe reconocer lo de B y nota una fuga puesta a propósito lo
// prueba salida-aislamiento-controles.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  BARRIDO,
  type Contexto,
  comoNegocio,
  contextosDelBarrido,
  type DosNegocios,
  dosNegocios,
  enCadaLlamada,
  enContextoDelBarrido,
  fugasDeB,
  funcionesDeLaApp,
  halladas,
  llamadas,
  NO_RESPONDEN,
  personasDeA,
  privadasDeB,
} from "./salida.ts";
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

const contextoDeA = (): Contexto => ({ tipo: "negocio", g: r.a });

/**
 * Corre fn en otra base con el mismo recorrido, y la cierra. Cada persona y el
 * equipo se barren en la suya: los errores de todos en una pasan de los que
 * PGlite aguanta (ver personasDeA en salida.ts).
 */
async function enSuBase<T>(
  fn: (suya: PGlite, quien: Equipo, dos: DosNegocios) => Promise<T>,
): Promise<T> {
  const suya = await baseMigrada();
  try {
    await sembrarTalento(suya);
    const quien = await equipo(suya);
    return await fn(suya, quien, await dosNegocios(suya, quien));
  } finally {
    await suya.close();
  }
}

/** Lo que halla el barrido de un contexto. El de una persona abre a la misma del otro recorrido. */
async function barrer(c: Contexto): ReturnType<typeof fugasDeB> {
  if (c.tipo !== "persona") return fugasDeB(db, r, c, await funcionesDeLaApp(db));
  const cual = personasDeA(r).indexOf(c.cuenta);
  return enSuBase(async (suya, _quien, dos) => {
    const cuenta = personasDeA(dos)[cual];
    if (cuenta === undefined) throw new Error("esa persona no es de las que el barrido abre");
    return fugasDeB(suya, dos, { tipo: "persona", cuenta }, await funcionesDeLaApp(suya));
  });
}

/** El barrido de cada contexto se corre una vez y lo leen todos los casos. */
const barridos = new Map<string, ReturnType<typeof fugasDeB>>();
function barrido(c: Contexto): ReturnType<typeof fugasDeB> {
  const clave = c.tipo === "negocio" ? c.g.negocio : c.tipo === "persona" ? c.cuenta : "equipo";
  const b = barridos.get(clave) ?? barrer(c);
  barridos.set(clave, b);
  return b;
}

/**
 * Las funciones que le responden al equipo. Lo que ve lo revisa
 * salida-vista-anotada (no ve a ninguna persona); aquí solo se cuentan.
 */
const respondenAlEquipo = (): Promise<Set<string>> =>
  enSuBase(async (suya, quien, { camino }) => {
    const todas = llamadas(await funcionesDeLaApp(suya), camino);
    return enContextoDelBarrido(suya, { tipo: "equipo", t: quien }, () =>
      enCadaLlamada(suya, todas, async () => {}),
    );
  });

/** Cada tabla de cualquier esquema con una columna que dice de qué negocio es la fila. */
async function tablasDeUnNegocio(): Promise<{ tabla: string; columna: string }[]> {
  const q = await db.query<{ tabla: string; columna: string }>(
    `select format('%I.%I', n.nspname, c.relname) as tabla, a.attname as columna
       from pg_catalog.pg_attribute a
       join pg_catalog.pg_class c on c.oid = a.attrelid
       join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
        and n.nspname not in ('pg_catalog', 'information_schema')
        and (a.attname in ('tenant_id', 'negocio_id')
             or (n.nspname, c.relname, a.attname) = ('nucleo', 'tenant', 'id'))
      order by 1`,
  );
  return q.rows;
}

describe("RNF-SEG-01: dos negocios no ven nada del otro (salida de la ola 5)", () => {
  it("RNF-SEG-01, RF-TAL-04: lo público de B, que es de una persona, no dice nada suyo: su aviso no dice su nombre, y tampoco su id, su RUC, su dirección ni sus postulantes", async () => {
    const publico = (
      await db.query<{ t: string }>(
        `select coalesce((select json_agg(x)::text from empleo.aviso_publicado x), '') ||
                coalesce((select json_agg(x)::text from empleo.opcion_publicada x), '') as t`,
      )
    ).rows[0]?.t as string;
    assert.sameMembers(halladas(publico, r.marcasDeB), r.publicasDeB);
  });

  it("RNF-SEG-01: con A abierto, ninguna tabla con tenant_id o negocio_id entrega una fila de B", async () => {
    const tablas = await tablasDeUnNegocio();
    assert.isNotEmpty(tablas);
    const fugas: string[] = [];
    const sinFilasDeB: string[] = [];
    for (const { tabla, columna } of tablas) {
      const deB = await db.query<{ n: number }>(
        `select count(*)::int as n from ${tabla} where ${columna} = $1`,
        [r.b.negocio],
      );
      const legible = (
        await db.query<{ l: boolean }>(
          "select has_table_privilege('coddvisor_app', $1, 'SELECT') as l",
          [tabla],
        )
      ).rows[0]?.l;
      if (legible && (deB.rows[0]?.n ?? 0) === 0) sinFilasDeB.push(tabla);
      const visto = await comoNegocio(db, r.a, async () => {
        const codigo = await codigoDeError(
          db,
          `select count(*)::int as n from ${tabla} where ${columna} = $1`,
          [r.b.negocio],
        );
        if (codigo) return { codigo, n: 0 };
        const q = await db.query<{ n: number }>(
          `select count(*)::int as n from ${tabla} where ${columna} = $1`,
          [r.b.negocio],
        );
        return { codigo: null, n: q.rows[0]?.n ?? 0 };
      });
      // Sin permiso de lectura (42501) tampoco ve nada: es lo esperado del plano de control.
      if (visto.codigo !== null && visto.codigo !== "42501")
        fugas.push(`${tabla}: error ${visto.codigo}`);
      if (visto.n > 0) fugas.push(`${tabla}: ${visto.n} filas de B`);
    }
    assert.deepEqual(fugas, []);
    // Si la aplicación lee una tabla de negocio donde el recorrido no deja nada
    // de B, la prueba no la cubre: hay que sumarle datos al recorrido.
    assert.deepEqual(sinFilasDeB, [], "el recorrido no deja filas de B en estas tablas");
  });

  it("RNF-SEG-01: con A abierto, ninguna tabla que la aplicación lee trae un dato de B ni de quien no le postuló a A", async () => {
    const tablas = (
      await db.query<{ tabla: string }>(
        `select format('%I.%I', n.nspname, c.relname) as tabla
           from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
          where c.relkind in ('r', 'p', 'v', 'm') and n.nspname not in ('pg_catalog', 'information_schema')
            and has_schema_privilege('coddvisor_app', n.oid, 'USAGE')
            and has_table_privilege('coddvisor_app', c.oid, 'SELECT')
          order by 1`,
      )
    ).rows.map((f) => f.tabla);
    assert.isNotEmpty(tablas);
    const fugas = await comoNegocio(db, r.a, async () => {
      const todas: string[] = [];
      for (const tabla of tablas) {
        const q = await db.query<{ t: string }>(
          `select coalesce(json_agg(x)::text, '') as t from ${tabla} x`,
        );
        for (const m of halladas(q.rows[0]?.t ?? "", privadasDeB(r))) todas.push(`${tabla}: ${m}`);
      }
      return todas;
    });
    assert.deepEqual(fugas, []);
  });

  it(
    "RNF-SEG-01: con A abierto, ninguna función que la aplicación ejecuta entrega un dato de B ni cambia lo de B, con ningún id de B",
    async () => {
      const { fugas, respondieron } = await barrido(contextoDeA());
      assert.deepEqual(fugas, []);
      // Las puertas que leen sí respondieron: la prueba no pasa por no llegar.
      for (const f of [
        "empleo.leer_postulaciones",
        "empleo.postulaciones_del_aviso",
        "identidad.integrantes",
      ])
        assert.isTrue(respondieron.has(f), `${f} no respondió con A abierto`);
    },
    BARRIDO,
  );

  it(
    "RNF-SEG-01: con las personas que le postularon a A abiertas, ninguna función entrega un dato de B ni de otra persona, ni cambia lo de B",
    async () => {
      for (const cuenta of personasDeA(r)) {
        const { fugas } = await barrido({ tipo: "persona", cuenta });
        assert.deepEqual(fugas, [], `con la persona ${cuenta} abierta`);
      }
    },
    BARRIDO,
  );

  it(
    "RNF-SEG-01: cada función que la aplicación ejecuta responde sin error en algún contexto del barrido, o dice por qué no",
    async () => {
      const firmas = await funcionesDeLaApp(db);
      const respondieron = new Set<string>();
      for (const c of contextosDelBarrido(r, t)) {
        const deEste =
          c.tipo === "equipo" ? await respondenAlEquipo() : (await barrido(c)).respondieron;
        for (const f of deEste) respondieron.add(f);
      }
      const todas = [...new Set(firmas.map((f) => f.funcion))];
      const nunca = todas.filter((f) => !respondieron.has(f));
      assert.sameMembers(
        nunca,
        Object.keys(NO_RESPONDEN),
        "una función que nunca responde no se revisa: búsquele su camino feliz o escriba en NO_RESPONDEN por qué no lo tiene",
      );
      // Las que no devuelven nada también se llaman: el barrido mira que no cambien lo de B.
      assert.isNotEmpty(firmas.filter((f) => f.sinRespuesta && respondieron.has(f.funcion)));
    },
    BARRIDO,
  );
});

describe("RF-TAL-10: el negocio no ve a quien no le postuló (salida de la ola 5)", () => {
  it("RF-TAL-10: con A abierto, leer la postulación a B o pedir el aviso de B no entrega nada y no anota nada", async () => {
    const antes = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [r.a.negocio],
    );
    const codigos = await comoNegocio(db, r.a, async () => [
      await codigoDeError(
        db,
        "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[r.deB.id]],
      ),
      await codigoDeError(db, "select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [
        r.deB.id,
      ]),
      await codigoDeError(db, "select * from empleo.mensajes_del_negocio($1, null, 50)", [
        r.deB.id,
      ]),
    ]);
    for (const c of codigos) assert.isNotNull(c, "A leyó algo de una postulación a B");
    const lista = await comoNegocio(
      db,
      r.a,
      async () =>
        (
          await db
            .query("select * from empleo.postulaciones_del_aviso($1, null, 50)", [r.avisoB])
            .catch(() => ({ rows: [] }))
        ).rows,
    );
    assert.deepEqual(lista, []);
    const despues = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [r.a.negocio],
    );
    assert.strictEqual(despues.rows[0]?.n, antes.rows[0]?.n);
  });

  it("RF-TAL-10: con A abierto, el perfil y las postulaciones de quien no le postuló no se leen de las tablas", async () => {
    const filas = await comoNegocio(db, r.a, async () => {
      const q = await db.query<{ n: number }>(
        `select (select count(*) from empleo.perfil_postulante where cuenta_id = any($1::uuid[]))
              + (select count(*) from empleo.postulacion where cuenta_id = any($1::uuid[])) as n`,
        [[r.deB.p.cuenta, r.sinPostular.cuenta, r.conEntrevista.p.cuenta]],
      );
      return Number(q.rows[0]?.n);
    });
    // Tampoco la de quien sí le postuló: el negocio lee solo por su puerta, que anota.
    assert.strictEqual(filas, 0);
  });
});
