// Un bloqueo hecho desde una postulación dice el negocio y la cuenta de esa
// postulación (RNF-SEG-01, RF-TAL-13). Lo encontró la revisión adversaria de
// R11: la puerta del negocio lee bloqueo por su negocio_id, y nada lo ataba a
// la postulación. Ahora una clave ata el negocio, un disparador rechaza otra
// cuenta (23514) y la postulación de un bloqueo solo cambia a vacía (CV001).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { comoQuedo, conSuNucleo } from "./restaurar.ts";
import { comoNegocio, postulante } from "./salida.ts";
import {
  avisoVisible,
  bloquear,
  consentimiento,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  opcionDe,
  postulacionCon,
  postularComo,
  proponer,
  responder,
  retirarAviso,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
let t: Equipo;
/** Una persona que postuló solo a B. */
let deB: { cuenta: string; id: string };
/** Una persona que postuló a A y bloqueó a A desde esa postulación. */
let bloqueoDeA: { cuenta: string; id: string; bloqueo: string };

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  const z = await postulante(db);
  deB = { cuenta: z.cuenta, id: await postularComo(db, z.cuenta, avisoB) };
  const w = await postulante(db);
  const idW = await postularComo(db, w.cuenta, avisoA);
  await enPersona(db, w.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [idW]),
  );
  const bloqueo = (
    await db.query<{ id: string }>("select id from empleo.bloqueo where postulacion_id = $1", [idW])
  ).rows[0]?.id as string;
  bloqueoDeA = { cuenta: w.cuenta, id: idW, bloqueo };

  // Una puerta de prueba como las de verdad (dueño coddvisor_puertas_empleo):
  // abre la puerta del negocio firmado y anota un bloqueo de su negocio.
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(`
      create function empleo.prueba_anotar_bloqueo(p_cuenta uuid, p_postulacion uuid) returns uuid
      language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
      declare
        v_id uuid := nucleo.uuid_nuevo();
      begin
        perform nucleo.abrir_puerta('empleo.prueba_anotar_bloqueo');
        insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
          values (v_id, p_cuenta, nucleo.tenant_actual(), p_postulacion, pg_catalog.now());
        perform nucleo.cerrar_puerta();
        return v_id;
      end $$`);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [
      "empleo.prueba_anotar_bloqueo(uuid,uuid)",
    ]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(
    "grant execute on function empleo.prueba_anotar_bloqueo(uuid,uuid) to coddvisor_app",
  );
}, 180_000);
afterAll(async () => {
  await db.close();
});

describe("RNF-SEG-01: un bloqueo dice el negocio y la cuenta de su postulación", () => {
  it("control: el bloqueo que deja bloquear_negocio dice el negocio de su postulación", async () => {
    const f = await db.query<{ negocio_id: string }>(
      "select negocio_id from empleo.bloqueo where id = $1",
      [bloqueoDeA.bloqueo],
    );
    assert.strictEqual(f.rows[0]?.negocio_id, a.negocio);
  });

  it("RNF-SEG-01: la base rechaza un bloqueo de A que cuelga de una postulación a B", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        `insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
           values (gen_random_uuid(), $1, $2, $3, now())`,
        [deB.cuenta, a.negocio, deB.id],
      ),
    );
    assert.isNotNull(codigo, "la base aceptó un bloqueo de A colgado de una postulación a B");
  });

  it("RNF-SEG-01: la base rechaza mover un bloqueo de A a una postulación a B", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, "update empleo.bloqueo set postulacion_id = $2 where id = $1", [
        bloqueoDeA.bloqueo,
        deB.id,
      ]),
    );
    assert.isNotNull(codigo, "la base dejó un bloqueo de A colgado de una postulación a B");
  });

  it("RNF-SEG-01: la base rechaza un bloqueo con otra cuenta que la de su postulación", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        `insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
           values (gen_random_uuid(), $1, $2, $3, now())`,
        [bloqueoDeA.cuenta, b.negocio, deB.id],
      ),
    );
    assert.isNotNull(
      codigo,
      "la base aceptó un bloqueo de una persona colgado de la postulación de otra",
    );
  });

  it("RNF-SEG-01: la puerta de A no puede anotar un bloqueo de A colgado de una postulación a B, que después ve", async () => {
    const r = await comoNegocio(db, a, async () => {
      const codigo = await codigoDeError(db, "select empleo.prueba_anotar_bloqueo($1, $2)", [
        deB.cuenta,
        deB.id,
      ]);
      await db.exec("reset role");
      const filas = await db.query<{ negocio_id: string; postulacion_id: string }>(
        "select negocio_id, postulacion_id from empleo.bloqueo where postulacion_id = $1",
        [deB.id],
      );
      return { codigo, filas: filas.rows };
    });
    assert.isNotNull(
      r.codigo,
      `la puerta de A anotó ${JSON.stringify(r.filas)}: un bloqueo de A sobre la postulación ${deB.id}, que es de B`,
    );
  });
});

describe("RF-TAL-13: bloquear a un negocio frena postular y esconde lo que ya se le envió", () => {
  const op = () => crypto.randomUUID();
  /** Una persona con dos postulaciones en Me interesa a dos avisos del mismo negocio, y un tercer aviso. */
  async function dosPostulaciones() {
    const uno = await postulacionCon(db, t);
    const avisoDos = await avisoVisible(db, uno.g, t);
    const dos = await postularComo(db, uno.cuenta, avisoDos);
    await enNegocio(db, uno.g, async () => {
      await leer(db, [dos]);
      await responder(db, dos, "me_interesa");
    });
    return { ...uno, avisoDos, dos, avisoTres: await avisoVisible(db, uno.g, t) };
  }
  const lista = (g: Negocio, aviso: string) =>
    enNegocio(db, g, async () =>
      (
        await db.query<{ id: string }>(
          "select id from empleo.postulaciones_del_aviso($1, null, 50)",
          [aviso],
        )
      ).rows.map((f) => f.id),
    );
  const cupo = (cuenta: string) =>
    enPersona(db, cuenta, async () =>
      (await db.query("select * from empleo.mi_cupo('XA')")).rows.at(0),
    );
  const intentaPostular = (cuenta: string, aviso: string) =>
    enPersona(db, cuenta, async () => {
      const { opcion, version } = await opcionDe(db, aviso);
      return codigoDeError(db, "select empleo.postular($1, $2, $3, $4)", [
        op(),
        opcion,
        version,
        await consentimiento(db),
      ]);
    });

  it("RF-TAL-13: postular a otro aviso del negocio bloqueado se rechaza con su código y el cupo no cambia", async () => {
    const c = await dosPostulaciones();
    await bloquear(db, c.cuenta, c.id);
    const antes = await cupo(c.cuenta);
    assert.strictEqual(await intentaPostular(c.cuenta, c.avisoTres), "CV176");
    assert.deepEqual(await cupo(c.cuenta), antes);
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where aviso_publicado_id = $1",
      [c.avisoTres],
    );
    assert.strictEqual(n.rows[0]?.n, 0);
    // El bloqueo es de ella y de ese negocio: otra persona postula, y ella postula a otro negocio.
    assert.isNull(await intentaPostular((await postulante(db)).cuenta, c.avisoTres));
    assert.isNull(
      await intentaPostular(c.cuenta, await avisoVisible(db, await negocioNuevo(db), t)),
    );
  });

  it("RF-TAL-13 y RF-TAL-15: con el cupo lleno, lee que lo bloqueó y no que su cupo está lleno", async () => {
    const c = await dosPostulaciones();
    await bloquear(db, c.cuenta, c.id);
    const politica = crypto.randomUUID();
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values ($1, 'XA', 'talento.cupo_de_postulaciones', '2000-01-01', 1, 'prueba')",
      [politica],
    );
    try {
      const otro = await negocioNuevo(db);
      await postularComo(db, c.cuenta, await avisoVisible(db, otro, t));
      const segundo = await avisoVisible(db, otro, t);
      assert.strictEqual(await intentaPostular(c.cuenta, segundo), "CV061", "control: cupo lleno");
      assert.strictEqual(await intentaPostular(c.cuenta, c.avisoTres), "CV176");
    } finally {
      await db.query("update empleo.politica set estado = 'eliminado' where id = $1", [politica]);
    }
  });

  it("RF-TAL-13 y RF-TAL-10: el negocio bloqueado deja de ver en su lista y de leer todas sus postulaciones, también la del otro aviso", async () => {
    const c = await dosPostulaciones();
    assert.deepEqual(await lista(c.g, c.avisoDos), [c.dos], "control: antes de bloquear la ve");
    await bloquear(db, c.cuenta, c.id);
    for (const [aviso, id] of [
      [c.aviso, c.id],
      [c.avisoDos, c.dos],
    ] as const) {
      assert.deepEqual(await lista(c.g, aviso), []);
      const codigos = await enNegocio(db, c.g, async () => ({
        leer: await codigoDeError(
          db,
          "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])",
          [op(), id],
        ),
        responder: await codigoDeError(
          db,
          "select empleo.responder($1, $2, 'para_la_proxima', null, 1)",
          [op(), id],
        ),
        mensajes: await codigoDeError(
          db,
          "select * from empleo.mensajes_del_negocio($1, null, null)",
          [id],
        ),
        seguimiento: await codigoDeError(db, "select empleo.seguimiento_de_postulacion($1)", [id]),
        // Las que escriben, igual: CV080 decía que la persona lo bloqueó (arreglo del 23-dic-2026).
        escribir: await codigoDeError(
          db,
          "select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')",
          [op(), id],
        ),
        proponer: await codigoDeError(
          db,
          "select empleo.proponer_entrevista($1, $2, $3::date, '10:00', 'por_llamada')",
          [op(), id, enDias(1)],
        ),
      }));
      assert.deepEqual(codigos, {
        leer: "CV064",
        responder: "CV064",
        mensajes: "CV064",
        seguimiento: "CV064",
        escribir: "CV064",
        proponer: "CV064",
      });
    }
  });

  it("RF-TAL-13: del lado de la persona nada cambia: sigue viendo sus postulaciones con su copia", async () => {
    const c = await dosPostulaciones();
    await bloquear(db, c.cuenta, c.id);
    const suyas = await enPersona(db, c.cuenta, async () => ({
      ids: (
        await db.query<{ id: string }>("select id from empleo.mis_postulaciones(null, null)")
      ).rows.map((f) => f.id),
      copia: (
        await db.query<{ c: { nombre: string } | null }>(
          "select empleo.mi_postulacion($1) -> 'copia' as c",
          [c.dos],
        )
      ).rows[0]?.c,
    }));
    assert.sameMembers(suyas.ids, [c.id, c.dos]);
    assert.isNotNull(suyas.copia);
  });

  it("RF-TAL-13 y RF-TAL-17: bloqueado y además retirado, el negocio lee lo mismo que si la persona se hubiera retirado", async () => {
    const c = await dosPostulaciones();
    await bloquear(db, c.cuenta, c.id);
    await retirarAviso(db, t, c.aviso);
    const lee = (id: string) =>
      enNegocio(db, c.g, () =>
        codigoDeError(db, "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])", [
          op(),
          id,
        ]),
      );
    // CV174 aquí delataría el bloqueo: quien se retiró sigue en CV064 (todas-las-puertas-del-negocio.test.ts).
    assert.strictEqual(await lee(c.id), "CV064");
    // La del otro aviso, que nadie retiró, también.
    assert.strictEqual(await lee(c.dos), "CV064");
  });
});

describe("RF-TAL-13, RF-TAL-16: bloquear con su núcleo, como al restaurar una copia", () => {
  it("RF-TAL-16: deja lo mismo que la puerta, en todas sus postulaciones a ese negocio", async () => {
    // Dos postulaciones suyas al mismo negocio, la primera con una cita vigente.
    const conDos = async () => {
      const c = await postulacionCon(db, t);
      await enNegocio(db, c.g, () => proponer(db, c.id));
      return { ...c, otra: await postularComo(db, c.cuenta, await avisoVisible(db, c.g, t)) };
    };
    const [conPuerta, conNucleo] = [await conDos(), await conDos()];
    const bloquearDe = () =>
      conSuNucleo<boolean>(db, "empleo.bloquear_negocio_de($1, $2)", [
        conNucleo.cuenta,
        conNucleo.otra,
      ]);
    await bloquear(db, conPuerta.cuenta, conPuerta.otra);
    assert.isTrue(await bloquearDe());
    const quedo = [await comoQuedo(db, conNucleo.id), await comoQuedo(db, conNucleo.otra)];
    assert.deepStrictEqual(quedo, [
      await comoQuedo(db, conPuerta.id),
      await comoQuedo(db, conPuerta.otra),
    ]);
    assert.deepInclude(quedo[0] as object, {
      bloqueos: 1,
      entrevistas: [["cancelada", "persona", false]],
    });
    // Ya estaba bloqueado: no cambia nada.
    assert.isFalse(await bloquearDe());
    assert.deepStrictEqual(await comoQuedo(db, conNucleo.id), quedo[0]);
  });

  it("RF-TAL-16: desde una postulación que no es suya, o que ya se vació, no bloquea a nadie, y no falla", async () => {
    // Un trabajo puede vaciar la postulación mientras se vuelve a olvidar: un
    // error aquí desharía toda la restauración.
    const [c, ajena, vaciada] = [
      await postulacionCon(db, t),
      await postulacionCon(db, t),
      await postulacionCon(db, t),
    ];
    await db.query("select empleo.olvidar_persona_de($1, false)", [vaciada.cuenta]);
    for (const [cuenta, id] of [
      [c.cuenta, ajena.id],
      [vaciada.cuenta, vaciada.id],
    ])
      assert.isNull(await conSuNucleo(db, "empleo.bloquear_negocio_de($1, $2)", [cuenta, id]));
    // La puerta sí lo dice.
    assert.strictEqual(
      await bloquear(db, c.cuenta, ajena.id).then(
        () => null,
        (e: { code?: string }) => e.code,
      ),
      "CV043",
    );
  });
});
