// R54, T1 a T3 (RF-TAL-61, RF-TAL-24): cuántas veces se abrió cada aviso. La anota la ruta pública, sin cuenta; la lee
// el negocio, contada hasta ayer y de 10 en 10, para que no diga quién miró. Nadie recibe nunca el número exacto.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  otroLocal,
  retirarAviso,
  sembrarTalento,
} from "./talento.ts";

const NAVEGADOR =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const ROBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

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

/** Una vista, como la ruta pública: sin cuenta. Devuelve si contó. */
async function mirar(aviso: string, navegador: string | null = NAVEGADOR): Promise<boolean> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ conto: boolean }>(
      "select empleo.anotar_vista_del_aviso($1, $2) as conto",
      [aviso, navegador],
    );
    await db.exec("commit");
    return r.rows[0]?.conto as boolean;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
async function mirarVeces(aviso: string, n: number) {
  for (let i = 0; i < n; i++) assert.isTrue(await mirar(aviso));
}
/** Pasa un día: lo contado hoy queda contado ayer. */
const pasaUnDia = (aviso: string) =>
  db.query(
    "update control.vistas_del_aviso set fecha_local = fecha_local - 1 where aviso_publicado_id = $1",
    [aviso],
  );
const guardado = async (aviso: string) =>
  (
    await db.query<{ n: number }>(
      "select vistas_de_antes + vistas_del_dia as n from control.vistas_del_aviso where aviso_publicado_id = $1",
      [aviso],
    )
  ).rows[0]?.n;

interface Fila {
  aviso_id: string;
  vistas_desde: number | null;
  menos_de: number | null;
  cuenta_desde: string | null;
}
const leidas = (g: Negocio, avisos: string[], cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<Fila>(
          "select aviso_id, vistas_desde, menos_de, cuenta_desde::text from empleo.vistas_de_avisos($1::uuid[])",
          [avisos],
        )
      ).rows,
    cuenta,
  );
/** Lo que lee el negocio de un aviso: «20 o más», «menos de 10». */
async function lee(g: Negocio, aviso: string) {
  const [f] = await leidas(g, [aviso]);
  return f && { desde: f.vistas_desde, menosDe: f.menos_de };
}

describe("RF-TAL-61: las vistas de un aviso", () => {
  it("RF-TAL-61: 25 hasta ayer y 5 hoy se leen 20 o más; mañana, 30 o más", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await mirarVeces(a, 25);
    assert.deepEqual(await lee(g, a), { desde: null, menosDe: 10 }, "hoy todavía no se dicen");
    await pasaUnDia(a);
    await mirarVeces(a, 5);
    assert.deepEqual(await lee(g, a), { desde: 20, menosDe: null });
    await pasaUnDia(a);
    assert.deepEqual(await lee(g, a), { desde: 30, menosDe: null });
  });

  it("RF-TAL-61: con 9 hasta ayer son menos de 10; con 10, 10 o más; sin ninguna, menos de 10", async () => {
    const g = await negocioNuevo(db);
    const [a, sin] = [await avisoVisible(db, g, t), await avisoVisible(db, g, t)];
    await mirarVeces(a, 9);
    await pasaUnDia(a);
    assert.deepEqual(await lee(g, a), { desde: null, menosDe: 10 });
    await mirar(a);
    await pasaUnDia(a);
    assert.deepEqual(await lee(g, a), { desde: 10, menosDe: null });
    assert.deepEqual(await lee(g, sin), { desde: null, menosDe: 10 });
  });

  it("RF-TAL-61: días sin que nadie mire no pierden lo contado", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await mirarVeces(a, 12);
    for (let i = 0; i < 3; i++) await pasaUnDia(a);
    assert.deepEqual(await lee(g, a), { desde: 10, menosDe: null });
    await mirar(a);
    assert.strictEqual(await guardado(a), 13);
  });

  it("RF-TAL-61: un robot, un pedido sin navegador, un aviso que no existe y uno retirado, pausado, cerrado o vencido no cuentan", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    assert.isFalse(await mirar(a, ROBOT));
    assert.isFalse(await mirar(a, ""));
    assert.isFalse(await mirar(a, null));
    assert.isFalse(await mirar(crypto.randomUUID()));
    assert.isUndefined(await guardado(a));
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '2 days', vence_en = now() - interval '1 day' where id = $1",
      [a],
    );
    assert.isFalse(await mirar(a), "vencido");
    const b = await avisoVisible(db, g, t);
    await db.query("update empleo.aviso_publicado set situacion = 'pausado' where id = $1", [b]);
    assert.isFalse(await mirar(b), "pausado");
    const c = await avisoVisible(db, g, t);
    await retirarAviso(db, t, c);
    assert.isFalse(await mirar(c), "retirado por el equipo");
    // Otro negocio: el plan de fábrica trae tres publicaciones al mes.
    const otro = await negocioNuevo(db);
    const d = await avisoVisible(db, otro, t);
    await enNegocio(db, otro, () =>
      db.query("select * from empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
        crypto.randomUUID(),
        d,
      ]),
    );
    assert.isFalse(await mirar(d), "cerrado");
  });

  it("RF-TAL-61: lo guardado no dice quién, desde dónde, con qué equipo ni a qué hora", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await mirarVeces(a, 2);
    const columnas = await db.query<{ c: string }>(
      `select column_name as c from information_schema.columns
        where table_schema = 'control' and table_name = 'vistas_del_aviso' order by ordinal_position`,
    );
    assert.deepEqual(
      columnas.rows.map((f) => f.c),
      [
        "aviso_publicado_id",
        "fecha_local",
        "vistas_del_dia",
        "vistas_de_antes",
        "cuenta_desde",
        "creado_en",
        "creado_por",
        "actualizado_en",
        "actualizado_por",
        "version",
        "estado",
      ],
    );
    const sellos = await db.query<{ sin_hora: boolean; sin_quien: boolean }>(
      `select creado_en = date_trunc('day', creado_en, 'UTC') and actualizado_en = date_trunc('day', actualizado_en, 'UTC') as sin_hora,
              creado_por is null and actualizado_por is null as sin_quien
         from control.vistas_del_aviso where aviso_publicado_id = $1`,
      [a],
    );
    assert.deepEqual(sellos.rows[0], { sin_hora: true, sin_quien: true });
  });

  it("RF-TAL-61: con el negocio abierto por quien mira, la fila tampoco guarda su cuenta", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await enNegocio(db, g, () =>
      db.query("select empleo.anotar_vista_del_aviso($1, $2)", [a, NAVEGADOR]),
    );
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.vistas_del_aviso where aviso_publicado_id = $1 and creado_por is null and actualizado_por is null",
      [a],
    );
    assert.strictEqual(r.rows[0]?.n, 1);
  });

  it("RF-TAL-61: la aplicación no lee la tabla, y el número exacto no sale por ninguna puerta", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select * from control.vistas_del_aviso"),
        "42501",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-61 y RF-TAL-18: quién lee las vistas", () => {
  it("RF-TAL-18: quien publica o revisa en el local las lee; de otro local o de otro negocio, no recibe fila", async () => {
    const g = await negocioNuevo(db);
    const ajeno = await negocioNuevo(db);
    const [a, deOtro] = [await avisoVisible(db, g, t), await avisoVisible(db, ajeno, t)];
    const segundo = await otroLocal(db, g);
    const deEseLocal = await integrante(db, g, "encargado", g.local);
    const delOtroLocal = await integrante(db, g, "encargado", segundo);
    assert.lengthOf(await leidas(g, [a, deOtro, crypto.randomUUID()]), 1);
    assert.lengthOf(await leidas(g, [a], deEseLocal), 1);
    assert.lengthOf(await leidas(g, [a], delOtroLocal), 0);
    // Ningún rol de fábrica publica sin revisar: este es de la prueba.
    await db.exec(`insert into identidad.rol (codigo, clave_de_texto, orden) values ('solo_publica', 'prueba', 90) on conflict do nothing;
      insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values ('solo_publica', 'talento.publicar_avisos') on conflict do nothing;`);
    assert.lengthOf(await leidas(g, [a], await integrante(db, g, "solo_publica")), 1);
    assert.lengthOf(await leidas(g, [a], await integrante(db, g, "vendedor")), 0);
  });

  it("RF-TAL-61: un borrador que nunca salió no trae vistas", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, t);
    const id = crypto.randomUUID();
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'P', 'T', false, $4::jsonb, null)",
        [crypto.randomUUID(), id, g.local, "[]"].map((v, i) =>
          i === 3
            ? JSON.stringify([
                {
                  sueldo: null,
                  unidad: null,
                  horasPorSemana: null,
                  diasPorSemana: null,
                  personas: null,
                },
              ])
            : v,
        ),
      ),
    );
    assert.lengthOf(await leidas(g, [id]), 0);
  });

  it("RF-TAL-61: un plan sin el derecho no las recibe; de fábrica, los tres lo traen", async () => {
    const planes = await db.query<{ plan_codigo: string; valor: number }>(
      "select plan_codigo, valor from configuracion.derecho where clave = 'talento.cifras_del_aviso' order by 1",
    );
    assert.deepEqual(planes.rows, [
      { plan_codigo: "contrata_seguido", valor: 1 },
      { plan_codigo: "gratis", valor: 1 },
      { plan_codigo: "varias_sedes", valor: 1 },
    ]);
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    const poner = (v: number) =>
      db.query(
        "update configuracion.derecho set valor = $1 where plan_codigo = 'gratis' and clave = 'talento.cifras_del_aviso'",
        [v],
      );
    await poner(0);
    try {
      assert.lengthOf(await leidas(g, [a]), 0);
    } finally {
      await poner(1);
    }
    assert.lengthOf(await leidas(g, [a]), 1);
  });

  it("RF-TAL-61: de a cuánto se dicen es una política con fecha, y nunca menos de 2", async () => {
    const poner = (valor: number) =>
      `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
         values (gen_random_uuid(), 'XA', 'talento.vistas_de_a', current_date - 1, ${valor}, 'prueba')`;
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await mirarVeces(a, 12);
    await pasaUnDia(a);
    // De a una sería el número exacto.
    await db.exec("begin");
    assert.strictEqual(await codigoDeError(db, poner(1)), "23514");
    await db.exec("rollback");
    await db.exec(poner(5));
    try {
      assert.deepEqual(await lee(g, a), { desde: 10, menosDe: null });
      await mirarVeces(a, 3);
      await pasaUnDia(a);
      assert.deepEqual(await lee(g, a), { desde: 15, menosDe: null });
    } finally {
      await db.exec(
        "update empleo.politica set estado = 'eliminado' where clave = 'talento.vistas_de_a' and pais_codigo = 'XA'",
      );
    }
  });

  it("RF-TAL-61: más de 200 avisos por vez se rechaza", async () => {
    const g = await negocioNuevo(db);
    const muchos = Array.from({ length: 201 }, () => crypto.randomUUID());
    const codigo = await leidas(g, muchos).then(
      () => null,
      (e: { code?: string }) => e.code,
    );
    assert.strictEqual(codigo, "22023");
  });

  it("RF-TAL-61: un aviso de antes dice desde qué día se cuenta; uno nuevo, no", async () => {
    const g = await negocioNuevo(db);
    const [deAntes, nuevo] = [await avisoVisible(db, g, t), await avisoVisible(db, g, t)];
    // Como lo deja la migración con los avisos que ya estaban publicados.
    await db.query(
      `insert into control.vistas_del_aviso (aviso_publicado_id, fecha_local, vistas_del_dia, vistas_de_antes, cuenta_desde)
         values ($1, '2026-12-30', 0, 0, '2026-12-30')`,
      [deAntes],
    );
    await mirar(deAntes);
    await mirar(nuevo);
    const filas = new Map((await leidas(g, [deAntes, nuevo])).map((f) => [f.aviso_id, f]));
    assert.strictEqual(filas.get(deAntes)?.cuenta_desde, "2026-12-30");
    assert.isNull(filas.get(nuevo)?.cuenta_desde);
  });
});
