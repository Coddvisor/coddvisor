// El revisor ve una apertura sin negocio también en una función escrita con
// el cuerpo del estándar SQL (begin atomic), que guarda su cuerpo en
// pg_proc.prosqlbody y deja prosrc vacío (BD-14, RNF-SEG-01). Lo encontró la
// revisión adversaria de R11: el revisor solo leía prosrc, y una cuarta
// apertura así pasaba sin aviso.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, comoRol, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let a: Negocio;
let deB: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  a = await negocioNuevo(db);
  const b = await negocioNuevo(db);
  await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  deB = await postularComo(db, await personaConPerfil(db), avisoB);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

describe("BD-14: el revisor ve toda apertura sin negocio, también con el cuerpo del estándar SQL", () => {
  it("BD-14: una puerta begin atomic que abre sin negocio, fuera de APERTURAS_SIN_NEGOCIO, se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create function empleo.cuarta_atomica() returns setof uuid language sql security definer
        set search_path = pg_catalog, pg_temp
        begin atomic
          select nucleo.abrir_puerta_sin_negocio('empleo.cuarta_atomica');
          select p.id from empleo.postulacion p;
        end;
        comment on function empleo.cuarta_atomica() is 'Una puerta del negocio, escrita con el cuerpo del estándar.';
        select nucleo.preparar_puerta('empleo.cuarta_atomica()');
        grant execute on function empleo.cuarta_atomica() to coddvisor_app;
      `);
      // Control de la prueba: es una apertura sin negocio de verdad. Con A
      // abierto por el portero, entrega la postulación de B.
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, a.cuenta, a.negocio]);
      const vistas = await db.query<{ id: string }>(
        "select x as id from empleo.cuarta_atomica() x",
      );
      assert.include(
        vistas.rows.map((x) => x.id),
        deB,
        "control de la prueba: la puerta no abrió sin negocio",
      );
      await db.exec("reset role");

      const faltas = (await revisarCatalogo(consultar, "talento-comunidad")).join("\n");
      assert.include(
        faltas,
        "empleo.cuarta_atomica: abre la puerta sin negocio y no está en APERTURAS_SIN_NEGOCIO",
        "el revisor no ve la cuarta apertura sin negocio",
      );
    });
  });
});
