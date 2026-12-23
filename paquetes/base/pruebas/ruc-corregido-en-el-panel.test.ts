// RF-TAL-02 (R29 de Talento): lo que se supo del RUC anterior no vale para el
// nuevo, tampoco en la lista de negocios del panel del equipo. De la revisión
// adversaria del 22-dic-2026.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  negocioNuevo,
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

type Fila = { id: string; situacionDelRuc: string | null; desde: string | null };

describe("RF-TAL-02: el panel del equipo después de corregir el RUC", () => {
  it("RF-TAL-02: no muestra lo consultado del RUC anterior, y sí lo del nuevo", async () => {
    const g = await negocioNuevo(db);
    const consultar = (situacion: string) =>
      enNegocio(db, g, () =>
        db.query(
          `select empleo.anotar_verificacion(e.identificador_tributario, $1, false, 'prueba', clock_timestamp())
             from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()`,
          [situacion],
        ),
      );
    const enElPanel = async () => {
      const [f] = await enEquipo(db, t, async () => {
        const r = await db.query<{ r: { filas: Fila[] } }>(
          "select empleo.negocios_del_equipo(null, 50) as r",
        );
        return (r.rows[0]?.r.filas ?? []).filter((x) => x.id === g.negocio);
      });
      return f && [f.situacionDelRuc, f.desde !== null];
    };
    await consultar("de_baja");
    assert.deepEqual(await enElPanel(), ["de_baja", true]);

    await enNegocio(db, g, () =>
      db.query(
        `select empleo.corregir_identificador_tributario($1, e.identificador_tributario, $2)
           from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()`,
        [crypto.randomUUID(), `ruc-${crypto.randomUUID()}`],
      ),
    );
    assert.deepEqual(await enElPanel(), [null, false]);

    await consultar("activo_y_habido");
    assert.deepEqual(await enElPanel(), ["activo_y_habido", true]);
  });
});
