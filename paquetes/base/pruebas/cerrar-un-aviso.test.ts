// R8 de Talento (RF-TAL-23): cerrar un aviso le responde a quien esperaba.
// Lo que lee cada lado, la cuenta que ve el negocio antes de confirmar
// (empleo.vista_del_cierre) y el cierre con su motivo (empleo.cerrar_aviso).
// Para mover el reloj, las pruebas escriben la cara pública como el dueño de
// la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  bloquear,
  type Caso,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  leer,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  responder,
  retirarAviso,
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

/** La cara pública cerrada para corregir, con su plazo dentro de las fechas del aviso. */
const cerrarParaCorregir = (aviso: string, plazo = "2 days") =>
  db.query(
    `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '5 days',
       corregir_hasta = now() + $2::interval where id = $1`,
    [aviso, plazo],
  );

interface EnLista {
  id: string;
  situacion: string;
  situacion_a_la_vista: string;
  corregir_hasta: Date | null;
  ocupa_cupo: boolean;
}

const miLista = (cuenta: string) =>
  enPersona(
    db,
    cuenta,
    async () => (await db.query<EnLista>("select * from empleo.mis_postulaciones(null, 50)")).rows,
  );

const miPostulacion = (cuenta: string, id: string) =>
  enPersona(
    db,
    cuenta,
    async () =>
      (
        await db.query<{
          p: {
            situacion: string;
            situacionALaVista: string;
            corregirHasta: string | null;
            ocupaCupo: boolean;
          };
        }>("select empleo.mi_postulacion($1) as p", [id])
      ).rows[0]?.p,
  );

describe("RF-TAL-23: lo que lee la persona", () => {
  it("RF-TAL-23: la persona ve que el negocio lo está corrigiendo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await cerrarParaCorregir(aviso);

    const [enLista] = await miLista(cuenta);
    assert.strictEqual(enLista?.id, id);
    assert.strictEqual(
      enLista?.situacion_a_la_vista,
      "enviada",
      "mientras se corrige, sigue esperando",
    );
    assert.isNotNull(
      enLista?.corregir_hasta,
      "la lista no dice que el negocio lo está corrigiendo",
    );
    assert.isTrue(enLista?.ocupa_cupo);

    const detalle = await miPostulacion(cuenta, id);
    assert.strictEqual(detalle?.situacionALaVista, "enviada");
    assert.isNotNull(
      detalle?.corregirHasta,
      "el detalle no dice que el negocio lo está corrigiendo",
    );

    // Pasó el plazo sin volver: se lee que el negocio lo cerró y no ocupa cupo.
    await db.query(
      "update empleo.aviso_publicado set corregir_hasta = now() - interval '1 day' where id = $1",
      [aviso],
    );
    const [cerrada] = await miLista(cuenta);
    assert.strictEqual(cerrada?.situacion_a_la_vista, "aviso_cerrado");
    assert.isFalse(cerrada?.ocupa_cupo, "lo que se lee cerrado sigue ocupando cupo");
    const detalleCerrado = await miPostulacion(cuenta, id);
    assert.strictEqual(detalleCerrado?.situacionALaVista, "aviso_cerrado");
    assert.isFalse(detalleCerrado?.ocupaCupo);
  });
});

describe("RF-TAL-23: lo que lee el negocio", () => {
  it("RF-TAL-23: con la versión de antes del cierre, el negocio lee que terminó, no que otro respondió", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, await personaConPerfil(db), aviso);
    const [leida] = await enNegocio(db, g, () => leer(db, [id]));
    await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        crypto.randomUUID(),
        id,
        (leida as { version: number }).version,
      ]),
    );
    assert.strictEqual(codigo, "CV094");
  });

  it("RF-TAL-23: lo que ya se lee cerrado no recibe respuesta", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, await personaConPerfil(db), aviso);
    await enNegocio(db, g, () => leer(db, [id]));
    // El aviso venció: quien esperaba ya lee que terminó su plazo.
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [aviso],
    );

    const [leida] = await enNegocio(db, g, () => leer(db, [id]));
    const fila = leida as unknown as { situacion_a_la_vista: string; pasos: unknown[] };
    assert.strictEqual(fila.situacion_a_la_vista, "aviso_vencido");
    assert.deepEqual(fila.pasos, [], "el negocio ve toques sobre lo que ya se lee cerrado");

    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        crypto.randomUUID(),
        id,
        (leida as { version: number }).version,
      ]),
    );
    assert.strictEqual(codigo, "CV094", "el negocio respondió lo que la persona ya leyó cerrado");

    const lista = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ id: string; situacion_a_la_vista: string }>(
            "select id, situacion_a_la_vista from empleo.postulaciones_del_aviso($1, null, 50)",
            [aviso],
          )
        ).rows,
    );
    assert.strictEqual(lista.find((p) => p.id === id)?.situacion_a_la_vista, "aviso_vencido");

    const seguimiento = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ s: { situacionALaVista: string } }>(
            "select empleo.seguimiento_de_postulacion($1) as s",
            [id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(seguimiento?.situacionALaVista, "aviso_vencido");
  });
});

// ---------------------------------------------------------------------------
// Solicitud 3: cerrar con motivo
// ---------------------------------------------------------------------------
interface Cierre {
  situacion: string;
  avisadas: number;
  yaEstaba: boolean;
}
const cerrar = (
  aviso: string,
  motivo: string,
  desde: string,
  op: string = crypto.randomUUID(),
): Promise<Cierre> =>
  db
    .query<{ r: Cierre }>("select empleo.cerrar_aviso($1, $2, $3, $4) as r", [
      op,
      aviso,
      motivo,
      desde,
    ])
    .then((r) => r.rows[0]?.r as Cierre);

const vista = async (aviso: string) =>
  (
    await db.query<{
      v: { situacion: string; avisadas: number; corregirHasta: string | null };
    }>("select empleo.vista_del_cierre($1) as v", [aviso])
  ).rows[0]?.v;

const situaciones = async (aviso: string) =>
  (
    await db.query<{ s: string; n: number }>(
      `select situacion as s, count(*)::int as n from empleo.postulacion
        where aviso_publicado_id = $1 group by situacion order by situacion`,
      [aviso],
    )
  ).rows.map((f) => `${f.s}:${f.n}`);

const cara = async (aviso: string) =>
  (
    await db.query<{ situacion: string; corregir_hasta: Date | null; vence_en: Date }>(
      "select situacion, corregir_hasta, vence_en from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  ).rows[0];

/** Un aviso a la vista con tantas enviadas y tantas en Me interesa. */
async function avisoCon(enviadas: number, enMeInteresa = 0) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const cuentas: string[] = [];
  const ids: string[] = [];
  for (let i = 0; i < enviadas + enMeInteresa; i++) {
    const cuenta = await personaConPerfil(db);
    cuentas.push(cuenta);
    ids.push(await postularComo(db, cuenta, aviso));
  }
  for (const id of ids.slice(enviadas)) {
    await enNegocio(db, g, async () => {
      await leer(db, [id]);
      await responder(db, id, "me_interesa", null);
    });
  }
  return { g, aviso, cuentas, ids };
}

describe("RF-TAL-23: la confirmación y el cierre cuentan lo mismo", () => {
  it("RF-TAL-23: la confirmación dice cinco, cinco pasan y dos siguen, y su cupo vuelve", async () => {
    const { g, aviso, cuentas } = await avisoCon(5, 2);
    const v = await enNegocio(db, g, () => vista(aviso));
    assert.strictEqual(v?.avisadas, 5, "la confirmación no dice cinco");
    assert.strictEqual(v?.situacion, "publicado");
    assert.isNotNull(v?.corregirHasta, "la confirmación no dice hasta qué día puede corregirlo");

    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    assert.deepStrictEqual(r, { situacion: "cerrado", avisadas: 5, yaEstaba: false });
    assert.deepStrictEqual(await situaciones(aviso), ["aviso_cerrado:5", "me_interesa:2"]);
    assert.strictEqual((await cara(aviso))?.corregir_hasta, null);

    const pasos = await db.query<{ n: number }>(
      `select count(*)::int as n from empleo.postulacion_evento e
         join empleo.postulacion p on p.id = e.postulacion_id
        where p.aviso_publicado_id = $1 and e.hacia = 'aviso_cerrado' and e.quien = 'aviso'`,
      [aviso],
    );
    assert.strictEqual(pasos.rows[0]?.n, 5, "cada cierre deja su paso en la línea de tiempo");
    const [enLista] = await miLista(cuentas[0] as string);
    assert.strictEqual(enLista?.situacion_a_la_vista, "aviso_cerrado");
    assert.isFalse(enLista?.ocupa_cupo, "lo cerrado sigue ocupando cupo");
  });

  it("RF-TAL-23: una postulación eliminada no se cuenta", async () => {
    const { g, aviso, cuentas } = await avisoCon(2);
    // Olvidada la persona, su postulación queda vacía y eliminada.
    await enPersona(db, cuentas[0] as string, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.avisadas, 1);
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    assert.strictEqual(r.avisadas, 1);
  });

  it("RF-TAL-23: una fila en estado eliminado tampoco se cuenta ni recibe el cierre, aunque siga enviada", async () => {
    const { g, aviso, ids } = await avisoCon(2);
    // Hoy ninguna puerta la deja así: se pone a mano, sin disparadores.
    await db.exec("begin; set local session_replication_role = replica;");
    await db.query("update empleo.postulacion set estado = 'eliminado' where id = $1", [ids[0]]);
    await db.exec("commit");
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.avisadas, 1);
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    assert.strictEqual(r.avisadas, 1);
    assert.deepStrictEqual(await situaciones(aviso), ["aviso_cerrado:1", "enviada:1"]);
  });

  it("RF-TAL-13 y RF-TAL-23: el número no delata a quien bloqueó al negocio, y a esa persona también le llega el cierre", async () => {
    const { g, aviso, cuentas, ids } = await avisoCon(2);
    await bloquear(db, cuentas[0] as string, ids[0] as string);
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.avisadas, 1);
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    assert.strictEqual(r.avisadas, 1, "el número real delata el bloqueo");
    assert.deepStrictEqual(await situaciones(aviso), ["aviso_cerrado:2"]);
  });
});

describe("RF-TAL-23: cerrar para corregir", () => {
  it("RF-TAL-23: cerrar para corregir no cambia ninguna y fija el plazo de la política", async () => {
    const { g, aviso, ids } = await avisoCon(2, 1);
    const antes = await db.query(
      "select * from empleo.postulacion where id = any($1) order by id",
      [ids],
    );
    const prometido = (await enNegocio(db, g, () => vista(aviso)))?.corregirHasta;
    const r = await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    assert.deepStrictEqual(r, { situacion: "cerrado", avisadas: 0, yaEstaba: false });
    const despues = await db.query(
      "select * from empleo.postulacion where id = any($1) order by id",
      [ids],
    );
    assert.deepStrictEqual(despues.rows, antes.rows, "cerrar para corregir tocó una postulación");
    const c = await cara(aviso);
    assert.strictEqual(c?.situacion, "cerrado");
    const dias = (Number(c?.corregir_hasta) - Date.now()) / 86_400_000;
    assert.closeTo(dias, 10, 0.1, "el plazo no son los días de la política");
    assert.closeTo(Number(c?.corregir_hasta), Date.parse(String(prometido)), 60_000);
  });

  it("RF-TAL-23: el plazo para corregir nunca pasa del vencimiento", async () => {
    const { g, aviso } = await avisoCon(0);
    await db.query(
      "update empleo.aviso_publicado set vence_en = now() + interval '3 days' where id = $1",
      [aviso],
    );
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    const c = await cara(aviso);
    assert.strictEqual(Number(c?.corregir_hasta), Number(c?.vence_en));
  });

  it("RF-TAL-23: un aviso ya vencido no recibe plazo, y quien esperaba lee que terminó su plazo", async () => {
    const { g, aviso, cuentas } = await avisoCon(1);
    await db.query(
      `update empleo.aviso_publicado set publicado_en = now() - interval '9 days',
         vence_en = now() - interval '1 hour' where id = $1`,
      [aviso],
    );
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.corregirHasta, null);
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    assert.strictEqual((await cara(aviso))?.corregir_hasta, null);
    const [enLista] = await miLista(cuentas[0] as string);
    assert.strictEqual(enLista?.situacion_a_la_vista, "aviso_vencido");
  });

  it("RF-TAL-23: el negocio decide no publicarlo y el cierre llega en ese momento", async () => {
    const { g, aviso } = await avisoCon(3, 1);
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.avisadas, 3);
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "cerrado"));
    assert.deepStrictEqual(r, { situacion: "cerrado", avisadas: 3, yaEstaba: false });
    assert.strictEqual((await cara(aviso))?.corregir_hasta, null);
    assert.deepStrictEqual(await situaciones(aviso), ["aviso_cerrado:3", "me_interesa:1"]);
  });

  it("RF-TAL-23: pasado el plazo, terminarlo no revive lo que ya se leía cerrado", async () => {
    const { g, aviso, cuentas } = await avisoCon(1);
    await cerrarParaCorregir(aviso, "-1 days");
    await db.query("update empleo.aviso set situacion = 'cerrado' where id = $1", [aviso]);
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "cerrado"));
    assert.strictEqual(r.avisadas, 0, "avisó otra vez a quien ya lo leía cerrado");
    const [enLista] = await miLista(cuentas[0] as string);
    assert.strictEqual(enLista?.situacion_a_la_vista, "aviso_cerrado");
  });

  it("RF-TAL-23: un aviso cerrado para corregir se puede volver a publicar", async () => {
    const { g, aviso } = await avisoCon(1);
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    const s = await enNegocio(db, g, () =>
      db.query<{ s: string }>("select empleo.publicar_aviso($1, $2, 'cerrado') as s", [
        crypto.randomUUID(),
        aviso,
      ]),
    );
    assert.strictEqual(s.rows[0]?.s, "publicado");
    const c = await cara(aviso);
    assert.strictEqual(c?.situacion, "visible");
    assert.strictEqual(c?.corregir_hasta, null);
  });
});

describe("RF-TAL-23: repetir el cierre", () => {
  it("RF-TAL-23: el mismo op_id cierra una vez y devuelve el mismo número; con otro motivo, CV051", async () => {
    const { g, aviso } = await avisoCon(2);
    const op = crypto.randomUUID();
    const uno = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado", op));
    const dos = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado", op));
    assert.deepStrictEqual(dos, uno);
    assert.strictEqual(
      await enNegocio(db, g, () =>
        codigoDeError(db, "select empleo.cerrar_aviso($1, $2, 'corregir', 'publicado')", [
          op,
          aviso,
        ]),
      ),
      "CV051",
    );
  });

  it("RF-TAL-23: un pedido que no hizo nada, repetido cuando el aviso volvió a estar como se vio, no lo cierra", async () => {
    const { g, aviso } = await avisoCon(1);
    const ruc = (situacion: string) =>
      enNegocio(db, g, () =>
        db.query(
          `select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e
             where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())`,
          [situacion],
        ),
      );
    // El RUC lo pausa mientras el negocio mira «publicado».
    await ruc("no_habido");
    const op = crypto.randomUUID();
    const primera = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado", op));
    assert.deepStrictEqual(primera, { situacion: "pausado", avisadas: 0, yaEstaba: true });
    await ruc("activo_y_habido");
    await enNegocio(db, g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'pausado')", [crypto.randomUUID(), aviso]),
    );
    assert.deepStrictEqual(
      await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado", op)),
      primera,
    );
    assert.deepStrictEqual(await situaciones(aviso), ["enviada:1"]);
  });

  it("RF-TAL-23: dos integrantes terminan el aviso que se corrige: el segundo lee que ya estaba", async () => {
    const { g, aviso } = await avisoCon(1);
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    assert.deepStrictEqual(await enNegocio(db, g, () => cerrar(aviso, "termino", "cerrado")), {
      situacion: "cerrado",
      avisadas: 1,
      yaEstaba: false,
    });
    assert.deepStrictEqual(await enNegocio(db, g, () => cerrar(aviso, "termino", "cerrado")), {
      situacion: "cerrado",
      avisadas: 0,
      yaEstaba: true,
    });
  });

  it("RF-TAL-23: si ya no está como lo vio, no hace nada y responde cómo está", async () => {
    const { g, aviso } = await avisoCon(2);
    await enNegocio(db, g, () => cerrar(aviso, "corregir", "publicado"));
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "publicado"));
    assert.deepStrictEqual(r, { situacion: "cerrado", avisadas: 0, yaEstaba: true });
    assert.deepStrictEqual(await situaciones(aviso), ["enviada:2"]);
    assert.isNotNull((await cara(aviso))?.corregir_hasta);
  });

  it("RF-TAL-23: sin lo que vio, 22004; con un motivo fuera de la lista, 22023", async () => {
    const { g, aviso } = await avisoCon(0);
    const con = (motivo: string | null, desde: string | null) =>
      enNegocio(db, g, () =>
        codigoDeError(db, "select empleo.cerrar_aviso($1, $2, $3, $4)", [
          crypto.randomUUID(),
          aviso,
          motivo,
          desde,
        ]),
      );
    assert.strictEqual(await con("termino", null), "22004");
    assert.strictEqual(await con("termino", ""), "22004");
    assert.strictEqual(await con("me_aburri", "publicado"), "22023");
    assert.strictEqual(await con(null, "publicado"), "22023");
  });

  it("RF-TAL-17 y RF-TAL-23: cerrar no deshace un retiro del equipo: responde rechazado y no escribe nada", async () => {
    const { g, aviso } = await avisoCon(1);
    await retirarAviso(db, t, aviso);
    const antes = await db.query("select * from empleo.aviso where id = $1", [aviso]);
    assert.strictEqual((await enNegocio(db, g, () => vista(aviso)))?.avisadas, 0);
    for (const motivo of ["termino", "corregir"]) {
      const r = await enNegocio(db, g, () => cerrar(aviso, motivo, "rechazado"));
      assert.deepStrictEqual(r, { situacion: "rechazado", avisadas: 0, yaEstaba: true });
    }
    const despues = await db.query("select * from empleo.aviso where id = $1", [aviso]);
    assert.deepStrictEqual(despues.rows, antes.rows);
    assert.deepStrictEqual(await situaciones(aviso), ["enviada:1"]);
  });

  it("RF-TAL-17 y RF-TAL-23: guardar un aviso retirado y cerrarlo no le dice a la persona que lo cerró el negocio", async () => {
    const { g, aviso } = await avisoCon(1);
    await retirarAviso(db, t, aviso);
    // Guardarlo lo deja en borrador: la situación ya no dice que lo retiraron.
    await enNegocio(db, g, () =>
      db.query(
        `select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Otro puesto', 'Tareas', false, $4::jsonb,
           (select a.version from empleo.aviso a where a.id = $2))`,
        [
          crypto.randomUUID(),
          aviso,
          g.local,
          JSON.stringify([
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ]),
        ],
      ),
    );
    const r = await enNegocio(db, g, () => cerrar(aviso, "termino", "borrador"));
    assert.strictEqual(r.avisadas, 0);
    assert.deepStrictEqual(await situaciones(aviso), ["enviada:1"]);
  });
});

// ---------------------------------------------------------------------------
// T22: Me interesa sigue con el aviso cerrado o vencido
// ---------------------------------------------------------------------------
const anotarRuc = (c: Caso, situacion: string) =>
  enNegocio(db, c.g, () =>
    db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
      [situacion],
    ),
  );
const contacto = (c: Caso) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [crypto.randomUUID(), c.id]),
  );
const intentarProponer = (c: Caso) =>
  enNegocio(db, c.g, () =>
    codigoDeError(
      db,
      "select empleo.proponer_entrevista($1, $2, $3::date, '10:00', 'por_llamada')",
      [crypto.randomUUID(), c.id, enDias(2)],
    ),
  );
const procesoSigue = async (c: Caso) =>
  (
    await db.query<{ s: boolean }>("select empleo.el_proceso_sigue($1, $2) as s", [
      c.g.negocio,
      c.aviso,
    ])
  ).rows[0]?.s;

describe("RF-TAL-23: Me interesa sigue con el aviso cerrado o vencido", () => {
  for (const como of ["cerrado", "corrigiéndose", "vencido"]) {
    it(`RF-TAL-23 y RF-TAL-11: con el aviso ${como}, el negocio escribe y propone una entrevista, y llega`, async () => {
      const c = await postulacionCon(db, t);
      if (como === "vencido")
        await db.query(
          `update empleo.aviso_publicado set publicado_en = now() - interval '9 days',
             vence_en = now() - interval '1 hour' where id = $1`,
          [c.aviso],
        );
      else
        await enNegocio(db, c.g, () =>
          cerrar(c.aviso, como === "cerrado" ? "termino" : "corregir", "publicado"),
        );
      await enNegocio(db, c.g, () =>
        db.query("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [
          crypto.randomUUID(),
          c.id,
        ]),
      );
      const e = await enNegocio(db, c.g, () => proponer(db, c.id));
      assert.strictEqual(await enPersona(db, c.cuenta, () => aceptar(db, e)), "aceptada");
      assert.isNull(await contacto(c), "con la entrevista aceptada, el celular se entrega");
      const r = await enNegocio(db, c.g, () => responder(db, c.id, "para_la_proxima"));
      assert.strictEqual(r, "para_la_proxima", "Me interesa también se responde");
    });
  }

  it("RF-TAL-04 y RF-TAL-11: el pausado por el RUC sigue rechazando, y cerrarlo no entrega el celular", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.isNull(await contacto(c));

    const sinCita = await postulacionCon(db, t);
    const propuesta = await enNegocio(db, sinCita.g, () => proponer(db, sinCita.id));
    const otra = await postulacionCon(db, t);
    for (const x of [c, sinCita, otra]) await anotarRuc(x, "no_habido");
    for (const antes of ["pausado", "cerrado"]) {
      assert.strictEqual(await contacto(c), "CV079", `el celular salió con el aviso ${antes}`);
      assert.strictEqual(await intentarProponer(otra), "CV043", `se propuso con el aviso ${antes}`);
      assert.strictEqual(
        await enPersona(db, sinCita.cuenta, () =>
          codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, 1)", [
            crypto.randomUUID(),
            propuesta,
          ]),
        ),
        "CV043",
        `se aceptó con el aviso ${antes}`,
      );
      if (antes === "pausado")
        for (const x of [c, sinCita, otra])
          await enNegocio(db, x.g, () => cerrar(x.aviso, "termino", "pausado"));
    }
    // El RUC vuelve a estar activo y habido: el proceso sigue, sin publicar otra vez.
    await anotarRuc(c, "activo_y_habido");
    assert.isNull(await contacto(c));
  });

  it("RF-TAL-17 y RF-TAL-11: guardar un aviso retirado por el equipo no reabre la entrevista", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await procesoSigue(c), true);
    await retirarAviso(db, t, c.aviso);
    assert.strictEqual(await procesoSigue(c), false, "retirado, el proceso sigue");
    await enNegocio(db, c.g, () =>
      db.query(
        `select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Otro puesto', 'Tareas', false, $4::jsonb,
           (select a.version from empleo.aviso a where a.id = $2))`,
        [
          crypto.randomUUID(),
          c.aviso,
          c.g.local,
          JSON.stringify([
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ]),
        ],
      ),
    );
    assert.strictEqual(await procesoSigue(c), false, "guardarlo reabrió el proceso");
    await enNegocio(db, c.g, () => cerrar(c.aviso, "termino", "borrador"));
    assert.strictEqual(await procesoSigue(c), false, "cerrarlo reabrió el proceso");
    assert.strictEqual(await intentarProponer(c), "CV174");
  });

  it("RF-TAL-06: mientras el aviso espera al equipo, el proceso está detenido", async () => {
    const c = await postulacionCon(db, t);
    await db.query(
      `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
       values (gen_random_uuid(), $1, $2, 'aviso_retirado')`,
      [c.g.negocio, c.aviso],
    );
    assert.strictEqual(await procesoSigue(c), false);
  });
});
