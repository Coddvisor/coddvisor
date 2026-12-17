// Revisión de base de datos de Copias S1 (BD-19). H1 a H5 dicen lo que la base
// todavía no impide: van con it.fails y fallarán la suite el día que se
// arreglen, para quitar la marca. Sus columnas están en COPIAS_PENDIENTES (S6)
// o son fotos que la función de olvido vacía.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { COPIAS_PENDIENTES } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { type Caso, type Equipo, equipo, postulacionCon, sembrarTalento } from "./talento.ts";

let db: PGlite;
let t: Equipo;
let caso: Caso;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  caso = await postulacionCon(db, t);
}, 600_000);
afterAll(async () => {
  await db.close();
});

const uno = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T;

describe("BD-19: las etiquetas de la base", () => {
  it.fails("H1: membresia_de_cuenta, la copia no se puede desviar escribiéndola a ella", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_puertas_identidad");
      const error = await codigoDeError(
        db,
        "update control.membresia_de_cuenta set situacion_de_la_membresia = 'de_baja' where negocio_id = $1",
        [caso.g.negocio],
      );
      await db.exec("reset role");
      const r = await uno<{ original: string; copia: string }>(
        `select m.situacion as original, k.situacion_de_la_membresia as copia
           from identidad.membresia m join control.membresia_de_cuenta k
             on k.negocio_id = m.tenant_id and k.membresia_id = m.id where m.tenant_id = $1`,
        [caso.g.negocio],
      );
      assert.strictEqual(r.copia, r.original, `la base dejó escribir la copia (error: ${error})`);
    });
  });

  it.fails("H2: la cuenta de la línea de tiempo no cambia si la postulación conserva la suya", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`set local role ${MIGRADOR}`);
      await codigoDeError(
        db,
        "update empleo.postulacion_evento set cuenta_id = null where postulacion_id = $1",
        [caso.id],
      );
      const r = await uno<{ distintas: number }>(
        `select count(*)::int as distintas from empleo.postulacion_evento e
           join empleo.postulacion p on p.id = e.postulacion_id
          where p.id = $1 and e.cuenta_id is distinct from p.cuenta_id`,
        [caso.id],
      );
      assert.strictEqual(r.distintas, 0);
    });
  });

  it.fails("H3: vaciar la cuenta del original no deja las copias con la cuenta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`set local role ${MIGRADOR}`);
      await codigoDeError(
        db,
        `update empleo.postulacion set cuenta_id = null, situacion = 'olvidada', olvidado_en = now(),
           copia = null, celular_enviado = null where id = $1`,
        [caso.id],
      );
      const r = await uno<{ distintas: number }>(
        `select count(*)::int as distintas from empleo.postulacion_evento e
           join empleo.postulacion p on p.id = e.postulacion_id
          where p.id = $1 and e.cuenta_id is distinct from p.cuenta_id`,
        [caso.id],
      );
      assert.strictEqual(r.distintas, 0);
    });
  });

  it.fails("H4: el sistema de un acceso es el de su rol, también si el acceso no está activo", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`set local role ${MIGRADOR}`);
      await codigoDeError(
        db,
        `update control.equipo_coddvisor e set estado = 'inactivo',
           sistema = (select s.codigo from control.sistema_del_equipo s where s.codigo <> e.sistema limit 1)
         where e.cuenta_id = $1`,
        [t.cuenta],
      );
      const r = await uno<{ distintas: number }>(
        `select count(*)::int as distintas from control.equipo_coddvisor e
           join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
          where e.cuenta_id = $1 and e.sistema <> r.sistema`,
        [t.cuenta],
      );
      assert.strictEqual(r.distintas, 0);
    });
  });

  it.fails("H5: la copia de lo enviado, declarada foto, no la cambia nadie después", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`set local role ${MIGRADOR}`);
      const error = await codigoDeError(
        db,
        `update empleo.postulacion set copia = '{"nombre":"otra persona"}'::jsonb where id = $1`,
        [caso.id],
      );
      assert.isNotNull(error);
    });
  });

  it("H6: ninguna copia sabida queda sin etiqueta ni pendiente", async () => {
    const copias = [
      "control.membresia_de_cuenta.cuenta_id",
      "control.revision_del_equipo.negocio_id",
      "control.reporte_de_aviso.aviso_publicado_id",
      "control.reportes_del_dia.aviso_publicado_id",
      "empleo.aviso_publicado.puesto",
      "empleo.aviso_publicado.vence_en",
      "empleo.opcion_publicada.sueldo",
    ];
    const sin: string[] = [];
    for (const donde of copias) {
      const [e, tabla, col] = donde.split(".");
      const r = await uno<{ d: string | null }>(
        `select col_description(a.attrelid, a.attnum) as d from pg_attribute a
          where a.attrelid = $1::regclass and a.attname = $2`,
        [`${e}.${tabla}`, col],
      );
      if (!(donde in COPIAS_PENDIENTES) && !/\[(copia|foto)\b/.test(r.d ?? "")) sin.push(donde);
    }
    assert.deepStrictEqual(sin, []);
  });

  it("H7: opcion_publicada.orden se copia de aviso_opcion y no es «propio»", async () => {
    const r = await uno<{ d: string }>(
      `select col_description('empleo.opcion_publicada'::regclass, attnum) as d from pg_attribute
        where attrelid = 'empleo.opcion_publicada'::regclass and attname = 'orden'`,
    );
    assert.notInclude(r.d, "[propio]");
  });
});
