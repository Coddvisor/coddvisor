// R43, T13 (RF-TAL-05): cuántas publicaciones del mes usó el negocio y cuántas trae su plan se cuentan en un solo
// lugar, empleo.publicaciones_del_mes, y publicar decide con ella. Aquí se comparan las dos: mientras la cuenta dice
// que queda una, publicar deja; cuando dice que no, rechaza. Si otra ronda escribe publicar_aviso desde un cuerpo
// viejo, la última prueba falla.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db?.close();
});

/** El día de hoy en el local del negocio, como lo cuenta publicar. */
const HOY =
  "(select (now() at time zone l.zona_horaria)::date from nucleo.establecimiento l where l.tenant_id = nucleo.tenant_actual() limit 1)";

async function contar(dia = HOY): Promise<[number, number]> {
  const { rows } = await db.query<{ usadas: number; del_mes: number }>(
    `select * from empleo.publicaciones_del_mes(${dia})`,
  );
  const [f] = rows;
  assert.isDefined(f);
  return [f?.usadas ?? -1, f?.del_mes ?? -1];
}
const cuenta = (g: Negocio, dia?: string) => enNegocio(db, g, () => contar(dia));

/** Vuelve a gastar una publicación: cierra el aviso y lo publica otra vez. Devuelve el código del rechazo, o null. */
async function gastarOtra(g: Negocio, aviso: string): Promise<string | null> {
  await db.query(
    "update empleo.aviso set situacion = 'cerrado' where tenant_id = $1 and id = $2 and situacion = 'publicado'",
    [g.negocio, aviso],
  );
  return enNegocio(db, g, () =>
    codigoDeError(db, "select empleo.publicar_aviso($1, $2, 'cerrado')", [
      crypto.randomUUID(),
      aviso,
    ]),
  );
}

describe("RF-TAL-05: la cuenta de publicaciones del mes", () => {
  it("RF-TAL-05: publicar y la cuenta dan el mismo número, hasta la última", async () => {
    const g = await negocioNuevo(db);
    const [, trae] = await cuenta(g);
    assert.isAbove(trae, 1);
    assert.deepStrictEqual(await cuenta(g), [0, trae]);
    const aviso = await avisoVisible(db, g, t);
    for (let usadas = 1; usadas < trae; usadas++) {
      assert.deepStrictEqual(await cuenta(g), [usadas, trae]);
      assert.isNull(await gastarOtra(g, aviso));
    }
    assert.deepStrictEqual(await cuenta(g), [trae, trae]);
    assert.strictEqual(await gastarOtra(g, aviso), "CV050");
    // Lo rechazado no gastó nada.
    assert.deepStrictEqual(await cuenta(g), [trae, trae]);
  });

  it("RF-TAL-05: cuenta las del mes de ese día, y ninguna de otro negocio", async () => {
    const g = await negocioNuevo(db);
    const otro = await negocioNuevo(db);
    const [, trae] = await cuenta(g);
    await avisoVisible(db, g, t);
    assert.deepStrictEqual(await cuenta(g), [1, trae]);
    // El mismo mes desde cualquiera de sus días; el que sigue empieza de cero sin que nada se reinicie.
    const primero = `date_trunc('month', ${HOY})`;
    assert.deepStrictEqual(await cuenta(g, `${primero}::date`), [1, trae]);
    assert.deepStrictEqual(
      await cuenta(g, `(${primero} + interval '1 month' - interval '1 day')::date`),
      [1, trae],
    );
    assert.deepStrictEqual(await cuenta(g, `(${primero} + interval '1 month')::date`), [0, trae]);
    assert.deepStrictEqual(await cuenta(g, `(${primero} - interval '1 day')::date`), [0, trae]);
    assert.deepStrictEqual(await cuenta(otro), [0, trae]);
  });

  it("RF-TAL-05: sin un día no inventa un cero, y sin un negocio abierto no responde", async () => {
    const g = await negocioNuevo(db);
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select * from empleo.publicaciones_del_mes(null)"),
      ),
      "22004",
    );
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select * from empleo.publicaciones_del_mes(current_date)"),
        "CV041",
      );
    });
  });

  it("RF-TAL-05: publicar decide con esta cuenta y no lleva otra", async () => {
    const { rows } = await db.query<{ cuerpo: string }>(
      "select prosrc as cuerpo from pg_proc where oid = 'empleo.publicar_aviso(uuid,uuid,text)'::regprocedure",
    );
    const cuerpo = rows[0]?.cuerpo ?? "";
    assert.include(cuerpo, "empleo.publicaciones_del_mes(v_fecha)");
    assert.notInclude(cuerpo, "talento.publicaciones_al_mes");
  });
});
