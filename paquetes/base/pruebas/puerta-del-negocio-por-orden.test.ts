// La puerta del negocio hace solo lo que hacen sus puertas (RNF-SEG-01,
// RF-TAL-13; BD-14: «un rol de puertas tiene solo lo que usan sus puertas»).
// Lo encontró la revisión adversaria de R11: la política era para todo, y
// una puerta de A con un error podía levantar el bloqueo que la persona le
// puso a A, o postular en nombre de alguien. Ahora hay una política por
// orden: un bloqueo solo se lee y una postulación nunca se crea.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, MIGRADOR } from "./apoyo.ts";
import { comoNegocio, comoPersona, postulante } from "./salida.ts";
import {
  avisoVisible,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  postularComo,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let a: Negocio;
/** Postuló a A, A respondió Me interesa, y después bloqueó a A. */
let bloquea: { cuenta: string; id: string };
/** Postuló a A: su fila sirve de molde. */
let otra: string;
/** Nunca postuló a nadie. */
let nunca: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  a = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const p = await postulante(db);
  bloquea = { cuenta: p.cuenta, id: await postularComo(db, p.cuenta, avisoA) };
  otra = await postularComo(db, (await postulante(db)).cuenta, avisoA);
  nunca = (await postulante(db)).cuenta;
  await enNegocio(db, a, async () => {
    await leer(db, [bloquea.id]);
    await responder(db, bloquea.id, "me_interesa");
  });
  await enPersona(db, bloquea.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [bloquea.id]),
  );

  // Una puerta del negocio como las de verdad (dueño coddvisor_puertas_empleo,
  // abre la puerta firmada de su negocio) con un error: corre una sentencia
  // de más. Devuelve cuántas filas tocó.
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(`
      create function empleo.prueba_como_negocio(p_sql text, p_id uuid) returns integer
      language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
      declare
        v_n integer;
      begin
        perform nucleo.abrir_puerta('empleo.prueba_como_negocio');
        execute p_sql using p_id;
        get diagnostics v_n = row_count;
        perform nucleo.cerrar_puerta();
        return v_n;
      end $$`);
    await db.query("select nucleo.preparar_puerta('empleo.prueba_como_negocio(text,uuid)')");
  } finally {
    await db.exec("reset role");
  }
  await db.exec("grant execute on function empleo.prueba_como_negocio(text,uuid) to coddvisor_app");
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Lo que devuelve la puerta con el error, o su código si la base la frena. */
async function comoPuertaDeA(sql: string, id: string): Promise<number | string> {
  await db.exec("savepoint puerta");
  try {
    const r = await db.query<{ n: number }>("select empleo.prueba_como_negocio($1, $2) as n", [
      sql,
      id,
    ]);
    await db.exec("release savepoint puerta");
    return r.rows[0]?.n as number;
  } catch (e) {
    await db.exec("rollback to savepoint puerta");
    return (e as { code?: string }).code ?? "error";
  }
}

describe("RNF-SEG-01: la puerta del negocio escribe solo lo que sus puertas escriben", () => {
  it("RF-TAL-13: una puerta de A no levanta el bloqueo que la persona le puso a A, y A sigue sin poder escribirle (CV064)", async () => {
    const { tocadas, escribir } = await comoNegocio(db, a, async () => {
      const tocadas = await comoPuertaDeA(
        "update empleo.bloqueo set estado = 'inactivo' where postulacion_id = $1",
        bloquea.id,
      );
      const escribir = await codigoDeError(
        db,
        "select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, 'Hola otra vez')",
        [bloquea.id],
      );
      return { tocadas, escribir };
    });
    assert.notStrictEqual(
      tocadas,
      1,
      `la puerta de A levantó el bloqueo de la persona; escribirle después dio: ${escribir ?? "sin error, el mensaje se escribió"}`,
    );
    assert.strictEqual(escribir, "CV064", "con el bloqueo levantado, A le escribió");
    // El bloqueo es de verdad y sigue: CV064 también saldría de una postulación que no existe.
    const b = await db.query<{ estado: string }>(
      "select estado from empleo.bloqueo where postulacion_id = $1",
      [bloquea.id],
    );
    assert.deepStrictEqual(b.rows, [{ estado: "activo" }]);
  });

  it("RNF-SEG-01: una puerta de A no fabrica una postulación a nombre de quien nunca postuló", async () => {
    const columnas = (
      await db.query<{ c: string }>(
        `select a.attname as c from pg_catalog.pg_attribute a
          where a.attrelid = 'empleo.postulacion'::regclass and a.attnum > 0 and not a.attisdropped
          order by a.attnum`,
      )
    ).rows.map((x) => x.c);
    const valores = columnas.map((c) =>
      c === "id" ? "pg_catalog.gen_random_uuid()" : c === "cuenta_id" ? `'${nunca}'::uuid` : c,
    );
    const fabricar = `insert into empleo.postulacion (${columnas.join(", ")})
      select ${valores.join(", ")} from empleo.postulacion where id = $1`;
    // La puerta con el error corre y se confirma, como en la base real.
    const tocadas = await enNegocio(db, a, () => comoPuertaDeA(fabricar, otra));
    // Lo que ve después, como suyo, quien nunca postuló.
    const suyas = await comoPersona(
      db,
      nunca,
      async () =>
        (
          await db.query<{ id: string; situacion: string }>(
            "select id, situacion from empleo.postulacion",
          )
        ).rows,
    );
    assert.notStrictEqual(
      tocadas,
      1,
      `la puerta de A creó una postulación a nombre de otra persona, que la ve como suya: ${JSON.stringify(suyas)}`,
    );
    assert.isEmpty(suyas);
  });
});
