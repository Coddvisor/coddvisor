// Revisión adversaria de R15 (la primera entrevista por llamada, RF-TAL-14):
// las pruebas de salida tienen que mirar la puerta nueva del caso
// (direccionDelLocal). El recorrido lleva el caso del primer aviso de A
// (persona jurídica con la dirección verificada) y el de B (persona natural),
// y una primera entrevista en el local. Se rompe leer_caso a propósito para
// que entregue la dirección de una persona natural, y el barrido del equipo,
// tal como lo arma salida.ts, tiene que verlo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  BARRIDO,
  comoEquipo,
  type DosNegocios,
  dosNegocios,
  enCadaLlamada,
  funcionesDeLaApp,
  halladas,
  llamadas,
  queNoLlevaba,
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
}, 600_000);
afterAll(async () => {
  await db.close();
});

/** Lo que el barrido del equipo halla de las marcas dadas, al llamar leer_caso con cada id del recorrido. */
async function barrerLeerCaso(marcas: string[]): Promise<string[]> {
  const firmas = (await funcionesDeLaApp(db)).filter((f) => f.funcion === "empleo.leer_caso");
  const halladasEnElCaso: string[] = [];
  await comoEquipo(db, t, () =>
    enCadaLlamada(db, llamadas(firmas, r.camino), async (l, salida) => {
      for (const m of halladas(salida, queNoLlevaba(l.params, marcas)))
        halladasEnElCaso.push(`${l.funcion}(${JSON.stringify(l.params)}): ${m}`);
    }),
  );
  return halladasEnElCaso;
}

describe("RF-TAL-14: la dirección del local en las pruebas de salida", () => {
  it("RF-TAL-14: el recorrido lleva el caso del primer aviso de A y de B, y una primera entrevista en el local", async () => {
    const q = await db.query<{ negocio_id: string }>(
      "select negocio_id from control.revision_del_equipo where motivo_de_entrada = 'primer_aviso' and id = any($1::uuid[])",
      [r.camino.ids],
    );
    assert.sameMembers(
      q.rows.map((f) => f.negocio_id),
      [r.a.negocio, r.b.negocio],
    );
    const e = await db.query<{ modalidad: string }>(
      "select modalidad from empleo.entrevista where id = $1",
      [r.conEntrevista.entrevista],
    );
    assert.strictEqual(e.rows[0]?.modalidad, "en_local");
  });

  it(
    "RF-TAL-14: el barrido del equipo pasa por leer_caso con la dirección del local de A, y nunca con la de B",
    async () => {
      const direccionDeA = (
        await db.query<{ d: string }>(
          "select direccion as d from nucleo.establecimiento where tenant_id = $1 and id = $2",
          [r.a.negocio, r.a.local],
        )
      ).rows[0]?.d as string;
      const vistas = await barrerLeerCaso([direccionDeA, r.direccionDeB]);
      assert.isTrue(
        vistas.some((v) => v.endsWith(direccionDeA)),
        "el barrido no llegó a direccionDelLocal",
      );
      assert.deepEqual(
        vistas.filter((v) => v.endsWith(r.direccionDeB)),
        [],
      );
    },
    BARRIDO,
  );

  it(
    "RF-TAL-14: con leer_caso roto (dirección también a una persona natural), el barrido del equipo lo detecta",
    async () => {
      // La mutación: sin la condición de persona jurídica, dentro de una
      // transacción que se deshace.
      const def = (
        await db.query<{ d: string }>(
          "select pg_get_functiondef('empleo.leer_caso(uuid)'::regprocedure) as d",
        )
      ).rows[0]?.d as string;
      const rota = def.replace(
        / and empleo\.es_persona_juridica\(v_caso\.negocio_id\) then/,
        " then",
      );
      assert.notStrictEqual(rota, def, "no se pudo romper leer_caso");
      await db.exec(rota);
      try {
        const fugas = await barrerLeerCaso([r.direccionDeB]);
        assert.isAbove(fugas.length, 0, "el barrido no vio la dirección de una persona natural");
      } finally {
        await db.exec(def);
      }
    },
    BARRIDO,
  );
});
