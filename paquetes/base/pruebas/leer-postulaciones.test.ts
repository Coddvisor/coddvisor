// El negocio ve la copia, nunca el perfil (RF-TAL-10). La lista de un aviso no
// gasta lecturas ni trae de la persona más que el nombre de lo ya abierto; abrir una postulación pasa por una
// sola puerta, que revisa el permiso, traba y cuenta las lecturas del día,
// anota la vista y recién entrega.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  PERFIL_COMPLETO,
  personaConPerfil,
  postularComo,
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

/** Un negocio con su aviso visible y n postulaciones de personas distintas. */
async function conPostulaciones(n: number): Promise<{ g: Negocio; aviso: string; ids: string[] }> {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push(await postularComo(db, await personaConPerfil(db), aviso));
  return { g, aviso, ids };
}

const vistas = async (g: Negocio) =>
  (
    await db.query<{ total: number; gastan: number }>(
      "select count(*)::int as total, (count(*) filter (where usa_cupo))::int as gastan from control.postulacion_vista where negocio_id = $1",
      [g.negocio],
    )
  ).rows[0];

/** Un plan de prueba con una sola lectura al día, para el negocio. */
async function unaLecturaAlDia(g: Negocio): Promise<void> {
  await db.exec(`
    insert into configuracion.plan (codigo, clave_de_texto) values ('prueba_una_lectura', 'x') on conflict do nothing;
    insert into configuracion.derecho (plan_codigo, clave, valor) values
      ('prueba_una_lectura', 'talento.lecturas_al_dia', 1),
      ('prueba_una_lectura', 'talento.publicaciones_al_mes', 3),
      ('prueba_una_lectura', 'talento.opciones_por_aviso', 3),
      ('prueba_una_lectura', 'talento.dias_publicado', 30)
      on conflict do nothing;
  `);
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'prueba_una_lectura', now() - interval '1 minute')",
    [g.negocio],
  );
}

describe("RF-TAL-10: el negocio ve la copia, nunca el perfil", () => {
  it("RF-TAL-10: la lista de un aviso no trae datos personales y no gasta lecturas", async () => {
    const { g, aviso, ids } = await conPostulaciones(2);
    const lista = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<Record<string, unknown>>(
            "select * from empleo.postulaciones_del_aviso($1, null, null)",
            [aviso],
          )
        ).rows,
    );
    assert.sameMembers(
      lista.map((f) => f.id),
      ids,
    );
    for (const f of lista) {
      assert.notProperty(f, "copia");
      assert.notProperty(f, "cuenta_id");
      assert.notProperty(f, "celular_enviado");
      // Nadie las abrió: tampoco el nombre, que la lista dice solo de lo ya abierto (R41).
      assert.isNull(f.nombre);
      assert.notInclude(JSON.stringify(f), PERFIL_COMPLETO.nombre as string);
    }
    assert.deepStrictEqual(await vistas(g), { total: 0, gastan: 0 });
  });

  it("RF-TAL-10: la lista va por páginas de hasta 50, con su cursor", async () => {
    const { g, aviso, ids } = await conPostulaciones(3);
    const pagina = (cursor: string | null) =>
      enNegocio(db, g, async () =>
        (
          await db.query<{ id: string }>(
            "select id from empleo.postulaciones_del_aviso($1, $2, 2)",
            [aviso, cursor],
          )
        ).rows.map((f) => f.id),
      );
    const primera = await pagina(null);
    assert.lengthOf(primera, 2);
    const segunda = await pagina(primera[1] as string);
    assert.lengthOf(segunda, 1);
    assert.sameMembers([...primera, ...segunda], ids);
  });

  it("RF-TAL-10: leer una postulación anota la vista, gasta una lectura y entrega la copia, sin la cuenta ni la fecha de nacimiento", async () => {
    const { g, ids } = await conPostulaciones(1);
    const id = ids[0] as string;
    const filas = await enNegocio(db, g, () => leer(db, [id]));
    assert.lengthOf(filas, 1);
    const f = filas[0] as Record<string, unknown>;
    assert.strictEqual(f.id, id);
    assert.strictEqual((f.copia as Record<string, unknown>).nombre, PERFIL_COMPLETO.nombre);
    assert.isTrue(f.cumple_la_edad);
    assert.notProperty(f, "cuenta_id");
    assert.notProperty(f, "celular_enviado");
    assert.notInclude(JSON.stringify(f), PERFIL_COMPLETO.fechaNacimiento as string);
    assert.notInclude(JSON.stringify(f), PERFIL_COMPLETO.celular as string);
    assert.deepStrictEqual(await vistas(g), { total: 1, gastan: 1 });
    const primera = await db.query<{ v: boolean }>(
      "select vista_primera_en is not null as v from empleo.postulacion where id = $1",
      [id],
    );
    assert.isTrue(primera.rows[0]?.v);
  });

  it("RF-TAL-10: releer la misma postulación el mismo día anota la vista sin gastar otra lectura", async () => {
    const { g, ids } = await conPostulaciones(1);
    await enNegocio(db, g, () => leer(db, ids));
    await enNegocio(db, g, () => leer(db, ids));
    assert.deepStrictEqual(await vistas(g), { total: 2, gastan: 1 });
  });

  it("RF-TAL-10: con una lectura disponible, el segundo integrante que lee no recibe nada (CV068) y no se anota nada", async () => {
    const { g, ids } = await conPostulaciones(2);
    await unaLecturaAlDia(g);
    const encargado = await integrante(db, g, "encargado");
    await enNegocio(db, g, () => leer(db, [ids[0] as string]));
    const codigo = await enNegocio(
      db,
      g,
      () =>
        codigoDeError(
          db,
          "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
          [[ids[1]]],
        ),
      encargado,
    );
    assert.strictEqual(codigo, "CV068");
    assert.deepStrictEqual(await vistas(g), { total: 1, gastan: 1 });
    // Lo ya leído hoy se vuelve a leer sin gastar.
    const otra = await enNegocio(db, g, () => leer(db, [ids[0] as string]), encargado);
    assert.lengthOf(otra, 1);
  });

  it("RF-TAL-10: si no alcanzan las lecturas para todas, no entrega ninguna", async () => {
    const { g, ids } = await conPostulaciones(2);
    await unaLecturaAlDia(g);
    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [
        ids,
      ]),
    );
    assert.strictEqual(codigo, "CV068");
    assert.deepStrictEqual(await vistas(g), { total: 0, gastan: 0 });
  });

  it("RF-TAL-10: una persona que no le postuló a este negocio no existe para él (CV064)", async () => {
    const a = await conPostulaciones(0);
    const b = await conPostulaciones(1);
    const codigo = await enNegocio(db, a.g, () =>
      codigoDeError(db, "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [
        b.ids,
      ]),
    );
    assert.strictEqual(codigo, "CV064");
    const lista = await enNegocio(db, a.g, () =>
      codigoDeError(db, "select * from empleo.postulaciones_del_aviso($1, null, null)", [b.aviso]),
    );
    assert.strictEqual(lista, "CV043");
    assert.deepStrictEqual(await vistas(a.g), { total: 0, gastan: 0 });
  });

  it("RF-TAL-10: el rol del servidor no lee las postulaciones ni sus vistas leyendo las tablas", async () => {
    const { g, ids } = await conPostulaciones(1);
    await enNegocio(db, g, () => leer(db, ids));
    const r = await enNegocio(db, g, async () => ({
      postulaciones: (
        await db.query<{ n: number }>("select count(*)::int as n from empleo.postulacion")
      ).rows[0]?.n,
      perfiles: (
        await db.query<{ n: number }>("select count(*)::int as n from empleo.perfil_postulante")
      ).rows[0]?.n,
      vistas: await codigoDeError(db, "select * from control.postulacion_vista"),
    }));
    assert.deepStrictEqual(r, { postulaciones: 0, perfiles: 0, vistas: "42501" });
  });

  it("RF-TAL-10: un integrante sin permiso de revisar no lee (CV044)", async () => {
    const { g, ids } = await conPostulaciones(1);
    const vendedor = await integrante(db, g, "vendedor");
    const codigo = await enNegocio(
      db,
      g,
      () =>
        codigoDeError(
          db,
          "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
          [ids],
        ),
      vendedor,
    );
    assert.strictEqual(codigo, "CV044");
  });

  it("RF-TAL-10: una postulación retirada ya no la ve el negocio", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await enPersona(db, cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), id],
      ),
    );
    const r = await enNegocio(db, g, async () => ({
      lista: (
        await db.query("select * from empleo.postulaciones_del_aviso($1, null, null)", [aviso])
      ).rows.length,
      leer: await codigoDeError(
        db,
        "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[id]],
      ),
    }));
    assert.deepStrictEqual(r, { lista: 0, leer: "CV064" });
  });

  it("RF-TAL-10: se leen hasta 20 por vez", async () => {
    const { g } = await conPostulaciones(0);
    const ids = Array.from({ length: 21 }, () => crypto.randomUUID());
    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [
        ids,
      ]),
    );
    assert.strictEqual(codigo, "22023");
  });
});
