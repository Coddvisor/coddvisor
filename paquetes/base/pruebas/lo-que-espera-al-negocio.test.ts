// R30, T1 (RF-TAL-39): Mis avisos dice, por cada aviso, cuántas postulaciones esperan su primera respuesta y en
// cuántas conversaciones el último mensaje es de la persona. Son dos números: ningún dato de nadie, sin gastar
// lecturas, solo de los locales donde se revisa, y siempre iguales a lo que muestra la lista del aviso.
// Corre sobre PGlite, una conexión.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  responder,
  sembrarTalento,
} from "./talento.ts";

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

/** Un aviso a la vista con tantas postulaciones como se pidan, cada una de una persona distinta. */
async function avisoCon(cuantas: number, g?: Negocio) {
  const negocio = g ?? (await negocioNuevo(db));
  const aviso = await avisoVisible(db, negocio, t);
  const postulaciones: { cuenta: string; id: string }[] = [];
  for (let i = 0; i < cuantas; i++) {
    const cuenta = await personaConPerfil(db);
    postulaciones.push({ cuenta, id: await postularComo(db, cuenta, aviso) });
  }
  return { g: negocio, aviso, postulaciones };
}

interface Espera {
  esperan: number;
  escribieron: number;
}

/** Los dos números de cada aviso pedido, como los lee el negocio (o quien se diga). */
async function loQueEspera(
  g: Negocio,
  avisos: string[],
  cuenta = g.cuenta,
): Promise<Record<string, Espera>> {
  const filas = await enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ aviso_id: string; esperan_respuesta: number; le_escribieron: number }>(
          "select * from empleo.lo_que_espera_al_negocio($1::uuid[])",
          [avisos],
        )
      ).rows,
    cuenta,
  );
  return Object.fromEntries(
    filas.map((f) => [f.aviso_id, { esperan: f.esperan_respuesta, escribieron: f.le_escribieron }]),
  );
}

const nada: Espera = { esperan: 0, escribieron: 0 };
const de = (n: Record<string, Espera>, aviso: string) => n[aviso] ?? nada;

/** Cuántas filas de la lista del aviso siguen sin respuesta. */
const enLaLista = (g: Negocio, aviso: string) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::integer as n from empleo.postulaciones_del_aviso($1, null, null) where situacion_a_la_vista = 'enviada'",
          [aviso],
        )
      ).rows[0]?.n,
  );

const vistas = async () =>
  (await db.query<{ n: number }>("select count(*)::integer as n from control.postulacion_vista"))
    .rows[0]?.n;

const escribeNegocio = (g: Negocio, id: string) =>
  enNegocio(db, g, () =>
    db.query("select empleo.escribir_mensaje_del_negocio($1, $2, '¿Puede venir el lunes?')", [
      op(),
      id,
    ]),
  );
const escribePersona = (cuenta: string, id: string) =>
  enPersona(db, cuenta, () =>
    db.query("select empleo.escribir_mi_mensaje($1, $2, 'Sí, puedo.')", [op(), id]),
  );

const meInteresa = (g: Negocio, id: string) =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa");
  });

describe("RF-TAL-39: el negocio ve qué espera su respuesta", () => {
  it("RF-TAL-39: tres sin respuesta dan 3, y contar no anota vistas ni gasta lecturas", async () => {
    const c = await avisoCon(3);
    const antes = await vistas();
    assert.deepStrictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso), {
      esperan: 3,
      escribieron: 0,
    });
    assert.strictEqual(await vistas(), antes, "contar no es leer");
  });

  it("RF-TAL-39: al responder una baja a 2, y la retirada deja de contar", async () => {
    const c = await avisoCon(3);
    const [a, b] = c.postulaciones;
    await meInteresa(c.g, a?.id ?? "");
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).esperan, 2);
    await enPersona(db, b?.cuenta ?? "", () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [op(), b?.id],
      ),
    );
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).esperan, 1);
    assert.strictEqual(await enLaLista(c.g, c.aviso), 1);
  });

  it("RF-TAL-39: cuenta la conversación cuyo último mensaje es de la persona, hasta que el negocio responde", async () => {
    const c = await avisoCon(1);
    const [a] = c.postulaciones;
    const id = a?.id ?? "";
    await meInteresa(c.g, id);
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).escribieron, 0);
    await escribeNegocio(c.g, id);
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).escribieron, 0);
    await escribePersona(a?.cuenta ?? "", id);
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).escribieron, 1);
    await escribeNegocio(c.g, id);
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).escribieron, 0);
  });

  it("RF-TAL-39: silenciar no cambia los números, y quien bloqueó no se cuenta, como en la lista", async () => {
    const c = await avisoCon(3);
    const [a, b] = c.postulaciones;
    await meInteresa(c.g, a?.id ?? "");
    await escribeNegocio(c.g, a?.id ?? "");
    await escribePersona(a?.cuenta ?? "", a?.id ?? "");
    const antes = de(await loQueEspera(c.g, [c.aviso]), c.aviso);
    await enPersona(db, a?.cuenta ?? "", () =>
      db.query("select empleo.silenciar_conversacion($1, $2, true)", [op(), a?.id]),
    );
    assert.deepStrictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso), antes);
    await bloquear(db, b?.cuenta ?? "", b?.id ?? "");
    const despues = de(await loQueEspera(c.g, [c.aviso]), c.aviso);
    assert.strictEqual(despues.esperan, 1);
    assert.strictEqual(await enLaLista(c.g, c.aviso), 1);
  });

  it("RF-TAL-39: lo que ya no se puede responder porque el aviso venció no espera respuesta", async () => {
    const c = await avisoCon(2);
    await db.query(
      "update empleo.aviso_publicado set vence_en = pg_catalog.now() - interval '1 day' where id = $1",
      [c.aviso],
    );
    assert.strictEqual(de(await loQueEspera(c.g, [c.aviso]), c.aviso).esperan, 0);
  });

  it("RF-TAL-39: el encargado de un local no ve los números de otro, ni pidiéndolos", async () => {
    const c = await avisoCon(2);
    const otro = op();
    await db.query(
      `insert into nucleo.establecimiento
       select (jsonb_populate_record(e, jsonb_build_object('id', $2::uuid))).*
       from nucleo.establecimiento e where e.tenant_id = $1 and e.id = $3`,
      [c.g.negocio, otro, c.g.local],
    );
    const enElOtro = await avisoCon(1, { ...c.g, local: otro });
    const cuenta = await integrante(db, c.g, "encargado");
    await db.query(
      `update identidad.asignacion set establecimiento_id = $2 where tenant_id = $1 and membresia_id =
       (select m.id from identidad.membresia m where m.tenant_id = $1 and m.cuenta_id = $3)`,
      [c.g.negocio, otro, cuenta],
    );
    const numeros = await loQueEspera(c.g, [c.aviso, enElOtro.aviso], cuenta);
    assert.deepStrictEqual(Object.keys(numeros), [enElOtro.aviso]);
    assert.strictEqual(numeros[enElOtro.aviso]?.esperan, 1);
  });

  it("RF-TAL-39: quien no revisa postulantes no ve ningún número, y otro negocio tampoco", async () => {
    const c = await avisoCon(2);
    const vendedora = await integrante(db, c.g, "vendedor");
    assert.deepStrictEqual(await loQueEspera(c.g, [c.aviso], vendedora), {});
    const ajeno = await negocioNuevo(db);
    assert.deepStrictEqual(await loQueEspera(ajeno, [c.aviso]), {});
  });

  it("RF-TAL-39: quien publica en el local pero no revisa postulantes no recibe ningún número", async () => {
    const { g, aviso } = await avisoCon(1);
    const encargado = await integrante(db, g, "encargado");
    const contados = async () => Object.keys(await loQueEspera(g, [aviso], encargado)).length;
    assert.strictEqual(await contados(), 1, "control: el encargado revisa");
    const poner = (estado: string) =>
      db.query(
        `update identidad.permiso_de_rol set estado = $1
           where rol_codigo = 'encargado' and permiso_codigo = 'talento.revisar_postulantes'`,
        [estado],
      );
    await poner("inactivo");
    try {
      const publica = await enNegocio(
        db,
        g,
        async () =>
          (
            await db.query<{ ok: boolean }>(
              "select identidad.tiene_permiso('talento.publicar_avisos', $1) as ok",
              [g.local],
            )
          ).rows[0]?.ok,
        encargado,
      );
      assert.isTrue(publica, "control: sigue publicando");
      assert.strictEqual(await contados(), 0);
    } finally {
      await poner("activo");
    }
  });
});
