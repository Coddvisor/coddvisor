// Revisión adversaria de R3 (RF-TAL-16): después de olvidar, la cuenta de la
// persona no queda en ninguna columna fuera de su propia cuenta (clase
// persona, 02: «al olvidarla no debe quedar su cuenta en ninguna otra columna»).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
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

/** Cada columna uuid de cada tabla que todavía guarda la cuenta. */
async function dondeQuedaLaCuenta(cuenta: string): Promise<string[]> {
  const cols = (
    await db.query<{ s: string; t: string; c: string }>(
      `select n.nspname as s, c.relname as t, a.attname as c
         from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and a.attnum > 0 and not a.attisdropped and a.atttypid = 'uuid'::regtype
          and n.nspname not in ('pg_catalog', 'information_schema')`,
    )
  ).rows;
  const hallados: string[] = [];
  for (const { s, t: tabla, c } of cols) {
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from "${s}"."${tabla}" where "${c}" = $1`,
      [cuenta],
    );
    if ((r.rows[0]?.n ?? 0) > 0) hallados.push(`${s}.${tabla}.${c}`);
  }
  return hallados;
}

describe("RF-TAL-16: olvidar no deja la cuenta en otra columna", () => {
  it("RF-TAL-16: las vistas del negocio no quedan selladas con la cuenta olvidada", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, () => leer(db, [id]));
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));

    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1 and (actualizado_por = $2 or creado_por = $2)",
      [g.negocio, cuenta],
    );
    assert.strictEqual(
      r.rows[0]?.n,
      0,
      "la vista del negocio quedó sellada con la cuenta olvidada",
    );
  });

  it("RF-TAL-16: ninguna columna fuera de su cuenta, su proveedor y sus sesiones guarda la cuenta olvidada", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, () => leer(db, [id]));
    await enPersona(db, cuenta, () =>
      db.query(
        "select empleo.escribir_a_coddvisor(gen_random_uuid(), 'XA', 'una_consulta', 'Una consulta')",
      ),
    );
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const permitidas = [
      "control.cuenta.id",
      "control.cuenta.actualizado_por",
      "control.proveedor_cuenta.cuenta_id",
      "control.sesion.cuenta_id",
    ];
    assert.deepEqual(
      (await dondeQuedaLaCuenta(cuenta)).filter((x) => !permitidas.includes(x)),
      [],
    );
  });
});
