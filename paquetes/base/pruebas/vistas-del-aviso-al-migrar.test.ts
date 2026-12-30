// R54, T1 a T3 (RF-TAL-61): lo que encontró la revisión adversaria en las vistas de un aviso. La siembra de los que ya
// estaban publicados, el día del país en los sellos, y una lectura que no se rompe ni se hace lenta por avisos ajenos.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

const NAVEGADOR = "Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36";
let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 300_000);
afterAll(async () => {
  await db.close();
});

const mirar = (aviso: string, en = db) =>
  en.query("select empleo.anotar_vista_del_aviso($1, $2)", [aviso, NAVEGADOR]);
const leer = (g: Negocio, avisos: string[], en = db) =>
  enNegocio(
    en,
    g,
    async () =>
      (
        await en.query<{ aviso_id: string; cuenta_desde: string | null }>(
          "select aviso_id, cuenta_desde::text from empleo.vistas_de_avisos($1::uuid[])",
          [avisos],
        )
      ).rows,
  );
/** Corre con el reloj de la base puesto en ese instante: PGlite lo toma del de aquí. */
async function enElInstante<T>(instante: string, fn: () => Promise<T>): Promise<T> {
  const real = Date.now;
  Date.now = () => new Date(instante).getTime();
  try {
    return await fn();
  } finally {
    Date.now = real;
  }
}
const fila = async (aviso: string) =>
  (
    await db.query<{ dia: string; creado: string; actualizado: string; n: number }>(
      `select fecha_local::text as dia, (creado_en at time zone 'UTC')::text as creado,
              (actualizado_en at time zone 'UTC')::text as actualizado, vistas_del_dia + vistas_de_antes as n
         from control.vistas_del_aviso where aviso_publicado_id = $1`,
      [aviso],
    )
  ).rows[0];

describe("RF-TAL-61: el día de una vista es el del país", () => {
  it("RF-TAL-61: de tarde y de noche en Lima guardan lo mismo: el sello no dice la franja del día", async () => {
    const g = await negocioNuevo(db);
    const [tarde, noche] = [await avisoVisible(db, g, t), await avisoVisible(db, g, t)];
    // 15:30 y 20:30 del mismo día en Lima; en UTC, la segunda ya es el día siguiente.
    const hoy = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);
    const manana = new Date(Date.parse(hoy) + 86_400_000).toISOString().slice(0, 10);
    await enElInstante(`${hoy}T20:30:00Z`, () => mirar(tarde));
    await enElInstante(`${manana}T01:30:00Z`, () => mirar(noche));
    const esperada = { dia: hoy, creado: `${hoy} 00:00:00`, actualizado: `${hoy} 00:00:00`, n: 1 };
    assert.deepEqual(await fila(tarde), esperada);
    assert.deepEqual(await fila(noche), esperada);
  });

  it("RF-TAL-61: una vista que llega con el día de antes suma y no hace retroceder el día", async () => {
    const g = await negocioNuevo(db);
    const a = await avisoVisible(db, g, t);
    await mirar(a);
    await db.query(
      "update control.vistas_del_aviso set fecha_local = fecha_local + 1 where aviso_publicado_id = $1",
      [a],
    );
    const antes = await fila(a);
    await mirar(a);
    const despues = await fila(a);
    assert.strictEqual(despues?.dia, antes?.dia);
    assert.strictEqual(despues?.n, 2);
  });
});

describe("RF-TAL-61: leer las vistas de muchos avisos", () => {
  it("RF-TAL-61: un aviso ajeno de un país sin zona no rompe la lectura de los propios", async () => {
    const [g, otro] = [await negocioNuevo(db), await negocioNuevo(db)];
    const [propio, ajeno] = [await avisoVisible(db, g, t), await avisoVisible(db, otro, t)];
    await db.query("update empleo.aviso_publicado set pais_codigo = 'ZZ' where id = $1", [ajeno]);
    try {
      assert.deepEqual(
        (await leer(g, [propio, ajeno])).map((f) => f.aviso_id),
        [propio],
      );
    } finally {
      await db.query("update empleo.aviso_publicado set pais_codigo = 'XA' where id = $1", [ajeno]);
    }
  });

  it("RF-TAL-18: el permiso se pregunta una vez por local, no por aviso", async () => {
    const g = await negocioNuevo(db);
    const avisos = [];
    for (let i = 0; i < 3; i++) avisos.push(await avisoVisible(db, g, t));
    await db.exec("set track_functions = 'all'; select pg_stat_reset()");
    assert.lengthOf(await leer(g, avisos), 3);
    await db.query("select pg_stat_force_next_flush()");
    const r = await db.query<{ n: number }>(
      "select calls::int as n from pg_stat_user_functions where schemaname = 'identidad' and funcname = 'tiene_permiso'",
    );
    assert.strictEqual(r.rows[0]?.n, 1);
  });
});

describe("RF-TAL-61: la siembra de la migración", () => {
  it("RF-TAL-61: lo ya publicado dice desde qué día se cuenta; un borrador no se siembra y uno nuevo no lo dice", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const esta = todas.findIndex((m) => m.nombre.includes("vistas_del_aviso"));
    const v = await baseVacia();
    try {
      await crearMigrador(v);
      await aplicarMigraciones((s) => v.exec(s), todas.slice(0, esta), MIGRADOR);
      await sembrarTalento(v);
      const eq = await equipo(v);
      const g = await negocioNuevo(v);
      const deAntes = await avisoVisible(v, g, eq);
      const borrador = crypto.randomUUID();
      const vacia = [
        { sueldo: null, unidad: null, horasPorSemana: null, diasPorSemana: null, personas: null },
      ];
      await enNegocio(v, g, () =>
        v.query(
          "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'P', 'T', false, $4::jsonb, null)",
          [crypto.randomUUID(), borrador, g.local, JSON.stringify(vacia)],
        ),
      );
      await aplicarMigraciones((s) => v.exec(s), todas.slice(esta), MIGRADOR);
      const hoy = await v.query<{ d: string }>(
        "select (now() at time zone 'America/Lima')::date::text as d",
      );
      const sembradas = await v.query(
        "select aviso_publicado_id as id, cuenta_desde::text as d from control.vistas_del_aviso",
      );
      assert.deepEqual(sembradas.rows, [{ id: deAntes, d: hoy.rows[0]?.d }]);
      const nuevo = await avisoVisible(v, g, eq);
      await mirar(nuevo, v);
      const leidas = await leer(g, [deAntes, nuevo, borrador], v);
      assert.lengthOf(leidas, 2);
      assert.isNull(leidas.find((f) => f.aviso_id === nuevo)?.cuenta_desde);
    } finally {
      await v.close();
    }
  }, 300_000);
});
