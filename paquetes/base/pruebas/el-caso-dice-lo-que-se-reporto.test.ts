// R34 de Talento, solicitud 2 (RF-TAL-17): el equipo decide sobre lo que se
// reportó. El caso guarda qué versiones del aviso tocaron sus reportes, y al
// abrirlo se lee ese texto, aunque el negocio lo haya cambiado después. Nada
// dice quién reportó ni cuándo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseMigrada, baseVacia, codigoDeError, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  type Caso,
  casoPendiente,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  reportado,
  sembrarTalento,
} from "./talento.ts";

const ESTA = "20270129100000_el_caso_dice_lo_que_se_reporto.sql";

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

const op = () => crypto.randomUUID();

/** El negocio publica otra vez el aviso, tal como está. */
const publicar = (base: PGlite, c: Caso) =>
  enNegocio(base, c.g, () =>
    base.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [op(), c.aviso],
    ),
  );

/** Quien postuló reporta desde Mis postulaciones. */
const reportarDesdePostulacion = (base: PGlite, c: Caso) =>
  enPersona(base, c.cuenta, () =>
    base.query("select empleo.reportar_desde_postulacion($1, $2, 'discrimina')", [op(), c.id]),
  );

/** Las versiones anotadas en el caso: «papel número», en orden. */
const versiones = async (base: PGlite, caso: string) =>
  (
    await base.query<{ v: string }>(
      `select x.papel || ' ' || x.numero_de_version as v from control.version_del_caso x
        where x.revision_id = $1 order by x.numero_de_version, x.papel`,
      [caso],
    )
  ).rows.map((f) => f.v);

describe("RF-TAL-17: qué versiones tocó cada caso", () => {
  it("RF-TAL-17: los reportes de antes tienen su versión, y la tabla no guarda ninguna cuenta ni la hora", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => vieja.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < ESTA));
      await sembrarTalento(vieja);
      const te = await equipo(vieja);
      // Dos reportes de la versión 1 y uno de la 2, en el mismo caso.
      const c = await postulacionCon(vieja, te);
      const caso = await reportado(vieja, c.aviso);
      await reportado(vieja, c.aviso);
      await publicar(vieja, c);
      await reportarDesdePostulacion(vieja, c);
      assert.strictEqual(await casoPendiente(vieja, c.aviso, "reporte"), caso);

      await aplicar(todas.filter((m) => m.nombre >= ESTA));

      assert.deepEqual(await versiones(vieja, caso), ["publicada 1", "publicada 2"]);
      const { rows } = await vieja.query<{ filas: number; sin_cuenta: boolean; sin_hora: boolean }>(
        `select count(*)::int as filas, bool_and(creado_por is null) as sin_cuenta,
                bool_and(creado_en = date_trunc('day', creado_en, 'UTC')) as sin_hora
           from control.version_del_caso`,
      );
      assert.deepEqual(rows[0], { filas: 2, sin_cuenta: true, sin_hora: true });
    } finally {
      await vieja.close();
    }
  }, 180_000);

  it("RF-TAL-17: la tabla solo se anexa, y rechaza una cuenta, una hora y un papel que no es de la lista", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    const poner = (columnas: string, valores: string) =>
      codigoDeError(
        db,
        `insert into control.version_del_caso (revision_id, numero_de_version, ${columnas}) values ($1, 9, ${valores})`,
        [caso],
      );
    await db.exec("begin");
    try {
      assert.strictEqual(await poner("papel", "'reportada'"), "23514");
      // El sello vacía la cuenta y la hora de quien las escriba; sin él, las rechaza la tabla.
      assert.isNull(
        await poner("papel, creado_por, creado_en", "'aceptada', gen_random_uuid(), now()"),
      );
      const fila = await db.query<{ limpia: boolean }>(
        `select creado_por is null and creado_en = date_trunc('day', now(), 'UTC') as limpia
           from control.version_del_caso where revision_id = $1 and numero_de_version = 9`,
        [caso],
      );
      assert.isTrue(fila.rows[0]?.limpia);
      for (const cambio of [
        "update control.version_del_caso set papel = 'publicada' where revision_id = $1",
        "delete from control.version_del_caso where revision_id = $1",
      ]) {
        assert.strictEqual(await codigoDeError(db, cambio, [caso]), "CV002", cambio);
      }
      assert.strictEqual(await codigoDeError(db, "truncate control.version_del_caso"), "CV002");
      await db.exec("set local session_replication_role = replica");
      assert.strictEqual(
        await poner(
          "papel, creado_por, creado_en",
          "'publicada', gen_random_uuid(), date_trunc('day', now(), 'UTC')",
        ),
        "23514",
      );
      assert.strictEqual(
        await poner(
          "papel, creado_en",
          "'publicada', date_trunc('day', now(), 'UTC') + interval '1 minute'",
        ),
        "23514",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});
