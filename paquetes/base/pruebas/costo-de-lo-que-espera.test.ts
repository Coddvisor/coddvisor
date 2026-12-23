// R30 (RF-TAL-39): contar lo que espera al negocio no demora Mis avisos. El peor caso que llega: los 200 avisos
// que trae la ruta, cada uno con 200 postulaciones. El servidor corta cada consulta a los 8 segundos, y con ella
// se iría la pantalla entera. El límite deja holgura para una máquina lenta: con el arreglo toma cerca de 1,5 s;
// sin él, de 8 a 10. Corre sobre PGlite, una conexión.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { type Caso, enNegocio, equipo, postulacionCon, sembrarTalento } from "./talento.ts";

const LIMITE_MS = 5_000;
let db: PGlite;
let c: Caso;

/** Copia una fila con otros valores en algunas columnas. */
const copiar = (tabla: string, cambios: string, desde: string) =>
  db.exec(
    `insert into ${tabla}
       select (jsonb_populate_record(b, jsonb_build_object(${cambios}))).* from ${desde}`,
  );

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  c = await postulacionCon(db, await equipo(db), null);
  const tablas = [
    "empleo.aviso",
    "empleo.aviso_publicado",
    "control.aviso_publicado_de",
    "empleo.postulacion",
  ];
  const disparadores = (x: string) =>
    db.exec(tablas.map((n) => `alter table ${n} ${x} trigger all;`).join(""));
  await disparadores("disable");
  await db.exec(`create temp table n as select gen_random_uuid() id from generate_series(1, 199);
                 create temp table k as select gen_random_uuid() id from generate_series(1, 200);`);
  await copiar("empleo.aviso", "'id', n.id", `empleo.aviso b, n where b.id = '${c.aviso}'`);
  await copiar(
    "empleo.aviso_publicado",
    "'id', n.id",
    `empleo.aviso_publicado b, n where b.id = '${c.aviso}'`,
  );
  await copiar(
    "control.aviso_publicado_de",
    "'aviso_publicado_id', n.id",
    `control.aviso_publicado_de b, n where b.aviso_publicado_id = '${c.aviso}'`,
  );
  await copiar(
    "empleo.postulacion",
    "'id', gen_random_uuid(), 'aviso_publicado_id', n.id, 'cuenta_id', k.id",
    `empleo.postulacion b, n, k where b.id = '${c.id}'`,
  );
  await disparadores("enable");
  await db.exec("analyze");
}, 300_000);
afterAll(async () => {
  await db.close();
});

it("RF-TAL-39: contar 200 avisos con 200 postulaciones cada uno no demora la pantalla", async () => {
  const avisos = (
    await db.query<{ id: string }>("select id from empleo.aviso where tenant_id = $1", [
      c.g.negocio,
    ])
  ).rows.map((f) => f.id);
  const r = await enNegocio(db, c.g, async () => {
    const desde = performance.now();
    const { rows } = await db.query<{ esperan_respuesta: number }>(
      "select * from empleo.lo_que_espera_al_negocio($1::uuid[])",
      [avisos],
    );
    return {
      ms: performance.now() - desde,
      esperan: rows.reduce((s, f) => s + f.esperan_respuesta, 0),
    };
  });
  // 199 avisos con 200, y el primero con la suya.
  assert.strictEqual(r.esperan, 39_801);
  assert.isBelow(r.ms, LIMITE_MS);
}, 120_000);
