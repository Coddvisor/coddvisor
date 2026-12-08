// RF-TAL-03, decisión del 8-dic-2026: el sueldo mínimo se revisa una vez, el
// día en que el negocio publica. Si el mínimo sube mientras el aviso espera al
// equipo o mientras está pausado, aprobarlo o volver a publicarlo no lo frena:
// nada se traba por una fecha que el negocio no controla. Lo que se paga es lo
// de la ley de cada día; lo que se revisa al publicar es el aviso. Corre con
// PGlite y coddvisor_app; el equipo entra con su portero. El aumento se anota
// después de publicar, con fecha de hoy: es lo mismo que publicar la víspera y
// aprobar o reanudar el día del aumento, sin mover el reloj.
import type { PGlite } from "@electric-sql/pglite";
import { assert, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

/** Una opción al mes, justo en el mínimo de XA (1000) el día en que se publica. */
const EN_EL_MINIMO = JSON.stringify([
  { sueldo: "1000.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
]);

const ruc = (db: PGlite, situacion: string) =>
  db.query(
    "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
    [situacion],
  );

/** Guarda y publica el primer aviso del negocio, con el RUC activo y habido. */
async function publicar(db: PGlite, g: Negocio, aviso: string): Promise<string | undefined> {
  return enNegocio(db, g, async () => {
    await ruc(db, "activo_y_habido");
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), aviso, g.local, EN_EL_MINIMO],
    );
    return (
      await db.query<{ s: string }>("select empleo.publicar_aviso($1, $2) as s", [
        crypto.randomUUID(),
        aviso,
      ])
    ).rows[0]?.s;
  });
}

async function aprobar(db: PGlite, t: Equipo, aviso: string): Promise<void> {
  const revision = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [aviso],
    )
  ).rows[0]?.id;
  assert.isDefined(revision, "el aviso no está en la cola del equipo");
  await enEquipo(db, t, () =>
    db.query("select empleo.resolver_revision($1, true, null)", [revision]),
  );
}

/** El mínimo de XA sube a 1100 desde hoy. */
const subeElMinimo = (db: PGlite) =>
  db.query(
    `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
     values ('XA', 'laboral.sueldo_minimo.mensual', (now() at time zone 'UTC')::date, 'importe', '1100', 'XAA', 'norma de prueba: el aumento')`,
  );

/** Lo público del aviso: su situación y el sueldo de su opción. */
async function publico(db: PGlite, aviso: string) {
  return (
    await db.query<{ situacion: string; sueldo: string }>(
      `select p.situacion, o.sueldo::text as sueldo
         from empleo.aviso_publicado p
         join empleo.opcion_publicada o on o.aviso_publicado_id = p.id and o.estado = 'activo'
        where p.id = $1 and p.estado = 'activo'`,
      [aviso],
    )
  ).rows[0];
}

describe("RF-TAL-03: el mínimo se revisa el día en que el negocio publica", () => {
  it("RF-TAL-03: si el mínimo sube mientras el aviso espera al equipo, aprobarlo lo publica con el sueldo que pasó al publicarse", async () => {
    const db = await baseMigrada();
    await sembrarTalento(db);
    const t = await equipo(db);
    const g = await negocioNuevo(db);
    const aviso = crypto.randomUUID();
    assert.strictEqual(await publicar(db, g, aviso), "en_revision");

    await subeElMinimo(db);
    await aprobar(db, t, aviso);

    assert.deepEqual(
      await publico(db, aviso),
      { situacion: "visible", sueldo: "1000.00" },
      "la aprobación del equipo volvió a mirar el mínimo de ese día",
    );
    await db.close();
  });

  it("RF-TAL-03: si el mínimo sube mientras el aviso está pausado por el RUC, volver a publicarlo lo muestra otra vez", async () => {
    const db = await baseMigrada();
    await sembrarTalento(db);
    const t = await equipo(db);
    const g = await negocioNuevo(db);
    const aviso = crypto.randomUUID();
    await publicar(db, g, aviso);
    await aprobar(db, t, aviso);
    await enNegocio(db, g, () => ruc(db, "no_habido"));
    assert.strictEqual((await publico(db, aviso))?.situacion, "pausado");

    await subeElMinimo(db);
    const situacion = await enNegocio(db, g, async () => {
      await ruc(db, "activo_y_habido");
      return (
        await db.query<{ s: string }>("select empleo.publicar_aviso($1, $2) as s", [
          crypto.randomUUID(),
          aviso,
        ])
      ).rows[0]?.s;
    });

    assert.strictEqual(situacion, "publicado", "volver a publicarlo volvió a mirar el mínimo");
    assert.deepEqual(await publico(db, aviso), { situacion: "visible", sueldo: "1000.00" });
    await db.close();
  });
});
