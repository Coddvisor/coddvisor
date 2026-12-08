// Revisión adversaria de R3: el cupo que ve la persona (empleo.mi_cupo) se lee
// con el día de UTC, y el que aplica postular, con el día del local del aviso.
// Cuando la política cambia ese día, la pantalla dice una cosa y postular hace otra.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  consentimiento,
  enPersona,
  equipo,
  negocioNuevo,
  opcionDe,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-15: el cupo que se muestra es el que se aplica", () => {
  it("RF-TAL-15: mi_cupo y postular leen la política con la misma fecha del hecho", async () => {
    const d = (
      await db.query<{ u: string; k: string; p: string }>(
        `select (now() at time zone 'UTC')::date::text as u,
                (now() at time zone 'Pacific/Kiritimati')::date::text as k,
                (now() at time zone 'Pacific/Pago_Pago')::date::text as p`,
      )
    ).rows[0] as { u: string; k: string; p: string };
    // Una zona cuyo día de hoy no es el de UTC: siempre hay una de las dos.
    const adelante = d.k !== d.u;
    const zona = adelante ? "Pacific/Kiritimati" : "Pacific/Pago_Pago";
    // Cupo 1 desde el día que ve una de las dos lecturas y no la otra.
    const desde = adelante ? d.k : d.u;
    await db.query(
      `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
       values (gen_random_uuid(), 'XA', 'talento.cupo_de_postulaciones', $1, 1, 'prueba')`,
      [desde],
    );
    const t = await equipo(db);
    const avisos: string[] = [];
    for (let i = 0; i < 2; i++) {
      const g = await negocioNuevo(db);
      avisos.push(await avisoVisible(db, g, t));
      await db.query("update nucleo.establecimiento set zona_horaria = $1 where tenant_id = $2", [
        zona,
        g.negocio,
      ]);
    }
    const cuenta = await personaConPerfil(db);
    await postularComo(db, cuenta, avisos[0] as string);

    const visto = await enPersona(db, cuenta, async () => {
      const r = await db.query<{ cupo: number; ocupadas: number }>(
        "select * from empleo.mi_cupo('XA')",
      );
      return r.rows[0] as { cupo: number; ocupadas: number };
    });
    const { opcion, version } = await opcionDe(db, avisos[1] as string);
    const n = await consentimiento(db);
    const error = await enPersona(db, cuenta, () =>
      codigoDeError(db, "select empleo.postular($1, $2, $3, $4)", [
        crypto.randomUUID(),
        opcion,
        version,
        n,
      ]),
    );
    // Si la pantalla dice que hay lugar, postular entra; si dice que no, no entra.
    expect(
      visto.ocupadas < visto.cupo,
      `mi_cupo dice ${visto.ocupadas} de ${visto.cupo}; postular respondió ${error ?? "bien"}`,
    ).toBe(error === null);
  });
});
