// R51, T3 (RF-TAL-58): lo que el Inicio dice de quienes esperan. Son los números de Mis avisos (RF-TAL-39) de todos
// los avisos, con la fecha de la primera que espera y cuándo termina cada aviso. Todo se llama con el rol de la
// aplicación y el negocio abierto por el portero, como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  otroLocal,
  personaConPerfil,
  postularComo,
  retirarAviso,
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
  await db.close();
});

interface Fila {
  aviso_id: string;
  esperan_respuesta: number;
  le_escribieron: number;
  postularon: number;
  primera_vence_en: Date | null;
  termina_en: Date;
}
const pendientes = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    async () => (await db.query<Fila>("select * from empleo.pendientes_del_negocio()")).rows,
    cuenta,
  );
async function unaMas(aviso: string) {
  const cuenta = await personaConPerfil(db);
  return { cuenta, id: await postularComo(db, cuenta, aviso) };
}
const columna = async (sql: string, id: string) =>
  (await db.query<{ v: Date }>(sql, [id])).rows[0]?.v?.getTime();

describe("RF-TAL-58: lo que espera al negocio en todos sus avisos", () => {
  it("RF-TAL-58 y RF-TAL-39: con 2 en un aviso y 4 en otro, los mismos números de Mis avisos; un aviso sin nadie no trae fila", async () => {
    const g = await negocioNuevo(db);
    const [a, b, vacio] = [
      await avisoVisible(db, g, t),
      await avisoVisible(db, g, t),
      await avisoVisible(db, g, t),
    ];
    for (const [aviso, n] of [
      [a, 2],
      [b, 4],
    ] as const)
      for (let i = 0; i < n; i++) await unaMas(aviso);
    const filas = await pendientes(g);
    assert.deepEqual(
      new Map(filas.map((f) => [f.aviso_id, f.esperan_respuesta])),
      new Map([
        [a, 2],
        [b, 4],
      ]),
    );
    const deMisAvisos = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<Fila>("select * from empleo.lo_que_espera_al_negocio($1::uuid[])", [
            [a, b, vacio],
          ])
        ).rows,
    );
    const tres = (f: Fila) => [f.esperan_respuesta, f.le_escribieron, f.postularon];
    for (const f of filas)
      assert.deepEqual(tres(f), tres(deMisAvisos.find((x) => x.aviso_id === f.aviso_id) as Fila));
  });

  it("RF-TAL-58: cuenta más de 200 avisos, el tope de Mis avisos", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const p = await unaMas(aviso);
    // Copias del aviso con su lado público y una postulación en cada una, sin pasar por las puertas.
    await db.exec("begin");
    try {
      const copiar = async (tabla: string, cambios: Record<string, string>, donde: string) => {
        const cols = (
          await db.query<{ c: string }>(
            `select quote_ident(attname) as c from pg_attribute
              where attrelid = $1::regclass and attnum > 0 and not attisdropped and attgenerated = ''`,
            [tabla],
          )
        ).rows.map((x) => x.c);
        await db.exec(
          `insert into ${tabla} (${cols.join(", ")})
             select ${cols.map((c) => cambios[c] ?? `o.${c}`).join(", ")}
               from ${tabla} o cross join copias n where ${donde}`,
        );
      };
      await db.exec(
        "create temp table copias on commit drop as select gen_random_uuid() as aviso, gen_random_uuid() as id from generate_series(1, 249)",
      );
      await copiar("empleo.aviso", { id: "n.aviso" }, `o.id = '${aviso}'`);
      await copiar(
        "empleo.aviso_publicado",
        { id: "n.aviso", referencia: "left(replace(n.aviso::text, '-', ''), 12)" },
        `o.id = '${aviso}'`,
      );
      await copiar(
        "control.aviso_publicado_de",
        { aviso_publicado_id: "n.aviso", id: "n.id" },
        `o.aviso_publicado_id = '${aviso}'`,
      );
      await copiar(
        "empleo.postulacion",
        { id: "n.id", aviso_publicado_id: "n.aviso" },
        `o.id = '${p.id}'`,
      );
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    const filas = await pendientes(g);
    assert.lengthOf(filas, 250);
    assert.strictEqual(
      filas.reduce((n, f) => n + f.esperan_respuesta, 0),
      250,
    );
  });

  it("RF-TAL-58: la fecha es la de la primera que cumple sus días, y el aviso dice cuándo termina", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const [antes, despues] = [await unaMas(aviso), await unaMas(aviso)];
    await db.query(
      "update empleo.postulacion set enviada_en = now() - interval '4 days', vence_en = now() + interval '6 days' where id = $1",
      [antes.id],
    );
    const [f] = await pendientes(g);
    const vence = "select vence_en as v from empleo.postulacion where id = $1";
    assert.strictEqual(f?.primera_vence_en?.getTime(), await columna(vence, antes.id));
    assert.isBelow(f?.primera_vence_en?.getTime() ?? 0, (await columna(vence, despues.id)) ?? 0);
    assert.strictEqual(
      f?.termina_en.getTime(),
      await columna("select vence_en as v from empleo.aviso_publicado where id = $1", aviso),
    );
  });

  it("RF-TAL-58 y RF-TAL-23: un aviso cerrado para corregirlo termina cuando acaba ese plazo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await unaMas(aviso);
    await db.query(
      `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '2 days',
         corregir_hasta = now() + interval '1 day' where id = $1`,
      [aviso],
    );
    const [f] = await pendientes(g);
    assert.strictEqual(f?.esperan_respuesta, 1);
    assert.strictEqual(
      f?.termina_en.getTime(),
      await columna("select corregir_hasta as v from empleo.aviso_publicado where id = $1", aviso),
    );
  });

  it("RF-TAL-58: quien espera desde hace más de 10 días sigue contando, con su fecha ya pasada", async () => {
    const g = await negocioNuevo(db);
    const p = await unaMas(await avisoVisible(db, g, t));
    await db.query(
      "update empleo.postulacion set enviada_en = now() - interval '11 days', vence_en = now() - interval '1 day' where id = $1",
      [p.id],
    );
    const [f] = await pendientes(g);
    assert.strictEqual(f?.esperan_respuesta, 1);
    assert.isBelow(f?.primera_vence_en?.getTime() ?? Number.POSITIVE_INFINITY, Date.now());
  });

  it("RF-TAL-58, RF-TAL-13, RF-TAL-16 y RF-TAL-17: retirarse, bloquear, olvidarse y el retiro del equipo dejan de contar, y su fecha no queda", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const [a, b, c] = [await unaMas(aviso), await unaMas(aviso), await unaMas(aviso)];
    await enPersona(db, a.cuenta, () =>
      db.query("select empleo.retirar_postulacion(gen_random_uuid(), $1, 'enviada')", [a.id]),
    );
    assert.strictEqual((await pendientes(g))[0]?.postularon, 2);
    await bloquear(db, b.cuenta, b.id);
    assert.strictEqual((await pendientes(g))[0]?.esperan_respuesta, 1);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    assert.deepEqual(await pendientes(g), []);
    const otro = await avisoVisible(db, g, t);
    await unaMas(otro);
    await retirarAviso(db, t, otro);
    assert.deepEqual(await pendientes(g), []);
  });

  it("RF-TAL-18: quien no revisa en ese local no recibe filas, y otro negocio tampoco", async () => {
    const g = await negocioNuevo(db);
    await unaMas(await avisoVisible(db, g, t));
    assert.lengthOf(await pendientes(g), 1, "control: la dueña sí");
    assert.deepEqual(await pendientes(g, await integrante(db, g, "vendedor")), []);
    assert.deepEqual(await pendientes(await negocioNuevo(db)), []);
  });

  it("RF-TAL-18: el encargado de un local recibe lo de su local y no lo de otro", async () => {
    const g = await negocioNuevo(db);
    await unaMas(await avisoVisible(db, g, t));
    const local = await otroLocal(db, g);
    const suyo = await avisoVisible(db, { ...g, local }, t);
    await unaMas(suyo);
    const encargado = await integrante(db, g, "encargado", local);
    assert.deepEqual(
      (await pendientes(g, encargado)).map((f) => f.aviso_id),
      [suyo],
    );
    assert.lengthOf(await pendientes(g), 2, "la dueña ve los dos");
  });

  it("RF-TAL-10: contar no gasta lecturas ni anota una vista", async () => {
    const g = await negocioNuevo(db);
    await unaMas(await avisoVisible(db, g, t));
    const huella = async () =>
      (
        await db.query(
          `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                  (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones,
                  (select count(*)::int from empleo.postulacion where negocio_id = $1 and vista_primera_en is not null) as abiertas`,
          [g.negocio],
        )
      ).rows[0];
    const antes = await huella();
    await pendientes(g);
    assert.deepEqual(await huella(), antes);
  });
});
