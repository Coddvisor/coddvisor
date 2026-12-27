// RF-TAL-13: bloquear se ve igual que retirarse también en lo que el negocio lee sin abrir una
// postulación (revisión adversaria del 23-dic-2026). Las puertas las compara
// todas-las-puertas-del-negocio.test.ts; aquí van las dos vías que esa lista no ve: lo que hace un
// trabajo (la revisión diaria del RUC) y lo que responde terminar un aviso cerrado antes de R8.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  avisoVisible,
  bloquear,
  type Caso,
  type Equipo,
  enNegocio,
  equipo,
  leer,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  responder,
  retirarse,
  sembrarTalento,
} from "./talento.ts";

const op = () => crypto.randomUUID();
type SeVa = typeof retirarse;

describe("RF-TAL-13 y RF-TAL-04: la revisión diaria del RUC", () => {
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

  /** Corre como la cola de trabajos (coddvisor_trabajos, sin portero). */
  async function comoTrabajos<T>(fn: () => Promise<T>): Promise<T> {
    await db.exec("begin; set local role coddvisor_trabajos;");
    try {
      const v = await fn();
      await db.exec("commit");
      return v;
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }

  /** Si el trabajo mira el RUC del negocio, y qué lee el negocio en otra postulación después. */
  async function loQueLee(seVa: SeVa | null) {
    const c = await postulacionCon(db, t);
    // Otra persona del mismo aviso, respondida con otro toque: el negocio la sigue viendo.
    const otra = await postularComo(db, await personaConPerfil(db), c.aviso);
    await enNegocio(db, c.g, async () => {
      await leer(db, [otra]);
      await responder(db, otra, "para_la_proxima");
      await db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [op(), c.aviso]);
    });
    if (seVa) await seVa(db, c.cuenta, c.id);
    // Pasa más de un día desde la última consulta del RUC.
    await db.exec("alter table control.verificacion_negocio disable trigger inmutable");
    await db.query(
      "update control.verificacion_negocio set consultado_en = now() - interval '25 hours' where negocio_id = $1",
      [c.g.negocio],
    );
    await db.exec("alter table control.verificacion_negocio enable always trigger inmutable");
    // Una vuelta del trabajo: el RUC del negocio ya no está habido.
    const seMira = await comoTrabajos(async () => {
      const planeados = await db.query<{ n: string }>(
        "select n from empleo.trabajo_negocios_por_revisar(1000) n",
      );
      if (!planeados.rows.some((f) => f.n === c.g.negocio)) return false;
      const r = await db.query<{ identificador: string; consultado_en: Date }>(
        "select identificador, consultado_en from empleo.trabajo_ruc_de($1)",
        [c.g.negocio],
      );
      await db.query(
        "select empleo.trabajo_anotar_verificacion($1, $2, $3, 'no_habido', false, 'prueba', $4)",
        [op(), c.g.negocio, r.rows[0]?.identificador, r.rows[0]?.consultado_en],
      );
      return true;
    });
    const enLocal = await enNegocio(db, c.g, async () => {
      const r = await db.query<{ m: string | null }>(
        "select empleo.seguimiento_de_postulacion($1) -> 'enLocal' ->> 'motivo' as m",
        [otra],
      );
      return r.rows[0]?.m;
    });
    return { seMira, enLocal };
  }

  it("RF-TAL-13: no sigue mirando el RUC solo por alguien que bloqueó al negocio, como no lo hace por quien se retiró", async () => {
    assert.isTrue((await loQueLee(null)).seMira, "control: con alguien en Me interesa, se mira");
    const conRetiro = await loQueLee(retirarse);
    assert.isFalse(conRetiro.seMira);
    assert.deepEqual(await loQueLee(bloquear), conRetiro);
  });
});

describe("RF-TAL-13 y RF-TAL-23: un aviso cerrado antes de R8", () => {
  it("RF-TAL-13: terminarlo responde lo mismo si quien esperaba bloqueó que si se retiró, y a quien bloqueó le llega el cierre", async () => {
    // La función de antes cerraba el aviso y dejaba las postulaciones esperando.
    const R8 = "20270110090000_cerrar_con_motivo.sql";
    const todas = await migracionesDe("talento-comunidad");
    const db = await baseVacia();
    try {
      await crearMigrador(db);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => db.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < R8));
      await sembrarTalento(db);
      const t = await equipo(db);
      const cerradoAntes = async () => {
        const g = await negocioNuevo(db);
        const aviso = await avisoVisible(db, g, t);
        const cuenta = await personaConPerfil(db);
        const id = await postularComo(db, cuenta, aviso);
        await enNegocio(db, g, () => db.query("select empleo.cerrar_aviso($1, $2)", [op(), aviso]));
        return { g, aviso, cuenta, id };
      };
      const seRetiro = await cerradoAntes();
      const bloqueo = await cerradoAntes();
      await aplicar(todas.filter((m) => m.nombre >= R8));
      await retirarse(db, seRetiro.cuenta, seRetiro.id);
      await bloquear(db, bloqueo.cuenta, bloqueo.id);
      const terminar = (c: Caso) =>
        enNegocio(db, c.g, async () => {
          const r = await db.query<{ r: unknown }>(
            "select empleo.cerrar_aviso($1, $2, 'termino', 'cerrado') as r",
            [op(), c.aviso],
          );
          return r.rows[0]?.r;
        });
      assert.deepEqual(await terminar(bloqueo), await terminar(seRetiro));
      const p = await db.query<{ situacion: string }>(
        "select situacion from empleo.postulacion where id = $1",
        [bloqueo.id],
      );
      assert.strictEqual(p.rows[0]?.situacion, "aviso_cerrado");
    } finally {
      await db.close();
    }
  }, 300_000);
});
