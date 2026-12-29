// Postular (RF-TAL-08), el cupo de la persona y los 10 días (RF-TAL-15), y lo
// que la persona ve de lo suyo y retirar (RF-TAL-09), con las puertas de
// empleo como las llama el servidor: coddvisor_app y la persona abierta por
// el portero.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { comoQuedo, conSuNucleo } from "./restaurar.ts";
import {
  avisoVisible,
  consentimiento,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  integrante,
  LLAVE,
  negocioNuevo,
  opcionDe,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulacionCon,
  postular,
  postularComo,
  proponer,
  retirarse,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
/** Avisos visibles de negocios distintos, para no gastar las publicaciones del mes de uno. */
const avisos: string[] = [];
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  for (let i = 0; i < 4; i++) avisos.push(await avisoVisible(db, await negocioNuevo(db), t));
});
afterAll(async () => {
  await db.close();
});

const aviso = (i: number) => avisos[i] as string;
const fila = async (id: string) =>
  (
    await db.query<{
      cuenta_id: string;
      copia: Record<string, unknown>;
      celular_enviado: string;
      numero_de_version_del_aviso: number;
      consentimiento_version: number;
      tiene_la_edad_minima: boolean;
      situacion: string;
      ocupa: boolean;
      dias: number;
    }>(
      `select cuenta_id, copia, celular_enviado, numero_de_version_del_aviso, consentimiento_version,
              tiene_la_edad_minima, situacion, vence_en > now() as ocupa,
              extract(day from vence_en - enviada_en)::int as dias
         from empleo.postulacion where id = $1`,
      [id],
    )
  ).rows[0];
const intento = (cuenta: string, sql: string, params: unknown[]) =>
  enPersona(db, cuenta, () => codigoDeError(db, sql, params));
const postularSql = "select empleo.postular($1, $2, $3, $4)";

describe("RF-TAL-08: postular", () => {
  it("RF-TAL-08: la postulación guarda la copia de lo enviado, la versión del aviso y la del consentimiento", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(0));
    const f = await fila(id);
    assert.deepStrictEqual(f?.copia, {
      nombre: PERFIL_COMPLETO.nombre,
      distrito: PERFIL_COMPLETO.distrito,
      oficios: PERFIL_COMPLETO.oficios,
      experiencia: PERFIL_COMPLETO.experiencia,
      presentacion: PERFIL_COMPLETO.presentacion,
    });
    assert.notProperty(f?.copia ?? {}, "fechaNacimiento");
    assert.strictEqual(f?.cuenta_id, cuenta);
    assert.strictEqual(f?.celular_enviado, PERFIL_COMPLETO.celular);
    assert.strictEqual(f?.numero_de_version_del_aviso, (await opcionDe(db, aviso(0))).version);
    assert.strictEqual(f?.consentimiento_version, await consentimiento(db));
    assert.isTrue(f?.tiene_la_edad_minima);
    assert.strictEqual(f?.situacion, "enviada");
    const eventos = await db.query<{ hacia: string; quien: string }>(
      "select hacia, quien from empleo.postulacion_evento where postulacion_id = $1",
      [id],
    );
    assert.deepStrictEqual(eventos.rows, [{ hacia: "enviada", quien: "persona" }]);
  });

  it("RF-TAL-08: la copia no cambia cuando la persona cambia su perfil después", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(1));
    await enPersona(db, cuenta, async () => {
      const v = (
        await db.query<{ v: number }>(
          "select version as v from empleo.perfil_postulante where cuenta_id = $1",
          [cuenta],
        )
      ).rows[0]?.v as number;
      await guardarPerfil(db, { ...PERFIL_COMPLETO, nombre: "Otro nombre" }, v);
    });
    assert.strictEqual((await fila(id))?.copia.nombre, PERFIL_COMPLETO.nombre);
  });

  it("RF-TAL-08: una persona menor de la edad mínima no postula, y no nace nada", async () => {
    const hoy = new Date();
    const nacio = `${hoy.getUTCFullYear() - 17}-01-01`;
    const cuenta = await personaConPerfil(db, { ...PERFIL_COMPLETO, fechaNacimiento: nacio });
    const { opcion, version } = await opcionDe(db, aviso(0));
    const codigo = await intento(cuenta, postularSql, [
      crypto.randomUUID(),
      opcion,
      version,
      await consentimiento(db),
    ]);
    assert.strictEqual(codigo, "CV059");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where cuenta_id = $1",
      [cuenta],
    );
    assert.strictEqual(n.rows[0]?.n, 0);
  });

  it("RF-TAL-08: la edad mínima es la mayor entre la de la ley del país y la de la política de Talento", async () => {
    const nacio = `${new Date().getUTCFullYear() - 19}-01-01`;
    const cuenta = await personaConPerfil(db, { ...PERFIL_COMPLETO, fechaNacimiento: nacio });
    const { opcion, version } = await opcionDe(db, aviso(0));
    await db.exec("begin");
    try {
      await db.exec(
        "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.edad_minima', '2000-01-01', 21, 'prueba')",
      );
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const codigo = await codigoDeError(db, postularSql, [
        crypto.randomUUID(),
        opcion,
        version,
        await consentimiento(db),
      ]);
      assert.strictEqual(codigo, "CV059", "la política de 21 no mandó sobre la ley de 18");
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-08: quien ya postuló a un aviso no postula otra vez, tampoco después de retirarse", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(2));
    const { opcion, version } = await opcionDe(db, aviso(2));
    const params = async () => [crypto.randomUUID(), opcion, version, await consentimiento(db)];
    assert.strictEqual(await intento(cuenta, postularSql, await params()), "CV060");
    await enPersona(db, cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), id],
      ),
    );
    assert.strictEqual(await intento(cuenta, postularSql, await params()), "CV060");
  });

  it("RF-TAL-08: el mismo pedido de postular repetido con el mismo op_id deja una sola postulación", async () => {
    const cuenta = await personaConPerfil(db);
    const op = crypto.randomUUID();
    const a = await enPersona(db, cuenta, () => postular(db, aviso(3), op));
    const b = await enPersona(db, cuenta, () => postular(db, aviso(3), op));
    assert.strictEqual(a, b);
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where cuenta_id = $1",
      [cuenta],
    );
    assert.strictEqual(n.rows[0]?.n, 1);
  });

  it("RF-TAL-08: con una versión del aviso o del consentimiento que no es la vigente, no postula (CV062)", async () => {
    const cuenta = await personaConPerfil(db);
    const { opcion, version } = await opcionDe(db, aviso(0));
    const c = await consentimiento(db);
    assert.strictEqual(
      await intento(cuenta, postularSql, [crypto.randomUUID(), opcion, version + 1, c]),
      "CV062",
    );
    assert.strictEqual(
      await intento(cuenta, postularSql, [crypto.randomUUID(), opcion, version, c + 1]),
      "CV062",
    );
  });

  it("RF-TAL-08: sin perfil completo no postula (CV063)", async () => {
    const sinPerfil = await cuentaDePrueba(db);
    const incompleto = await personaConPerfil(db, { nombre: "Ana", oficios: ["cocina"] });
    const { opcion, version } = await opcionDe(db, aviso(0));
    for (const cuenta of [sinPerfil, incompleto])
      assert.strictEqual(
        await intento(cuenta, postularSql, [
          crypto.randomUUID(),
          opcion,
          version,
          await consentimiento(db),
        ]),
        "CV063",
      );
  });

  it("RF-TAL-08: un integrante del negocio no postula a un aviso de ese negocio (CV071)", async () => {
    const g = await negocioNuevo(db);
    const x = await avisoVisible(db, g, t);
    const vendedor = await integrante(db, g, "vendedor");
    await enPersona(db, vendedor, () => guardarPerfil(db));
    const { opcion, version } = await opcionDe(db, x);
    assert.strictEqual(
      await intento(vendedor, postularSql, [
        crypto.randomUUID(),
        opcion,
        version,
        await consentimiento(db),
      ]),
      "CV071",
    );
  });

  it("RF-TAL-08: a un aviso cerrado o a una opción que no existe no se postula (CV043)", async () => {
    const g = await negocioNuevo(db);
    const x = await avisoVisible(db, g, t);
    const { opcion, version } = await opcionDe(db, x);
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      ),
    );
    const cuenta = await personaConPerfil(db);
    const c = await consentimiento(db);
    assert.strictEqual(
      await intento(cuenta, postularSql, [crypto.randomUUID(), opcion, version, c]),
      "CV043",
    );
    assert.strictEqual(
      await intento(cuenta, postularSql, [crypto.randomUUID(), crypto.randomUUID(), version, c]),
      "CV043",
    );
  });

  it("RF-TAL-08: sin una cuenta abierta por el portero no se postula ni se guarda un perfil (CV058)", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      assert.strictEqual(
        await codigoDeError(db, "select empleo.guardar_perfil($1, '{}'::jsonb, null)", [
          crypto.randomUUID(),
        ]),
        "CV058",
      );
      assert.strictEqual(
        await codigoDeError(db, postularSql, [crypto.randomUUID(), crypto.randomUUID(), 1, 1]),
        "CV058",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-08: guardar el perfil pide la versión que se vio (CV057) y oficios del catálogo", async () => {
    const cuenta = await personaConPerfil(db);
    assert.strictEqual(
      await intento(cuenta, "select empleo.guardar_perfil($1, $2::jsonb, $3)", [
        crypto.randomUUID(),
        JSON.stringify(PERFIL_COMPLETO),
        99,
      ]),
      "CV057",
    );
    assert.strictEqual(
      await intento(cuenta, "select empleo.guardar_perfil($1, $2::jsonb, $3)", [
        crypto.randomUUID(),
        JSON.stringify({ ...PERFIL_COMPLETO, oficios: ["astronauta"] }),
        1,
      ]),
      "22023",
    );
    const perfil = await enPersona(
      db,
      cuenta,
      async () =>
        (await db.query<{ p: Record<string, unknown> }>("select empleo.mi_perfil() as p")).rows[0]
          ?.p,
    );
    assert.strictEqual(perfil?.nombre, PERFIL_COMPLETO.nombre);
    assert.strictEqual(perfil?.fechaNacimiento, PERFIL_COMPLETO.fechaNacimiento);
    assert.strictEqual(perfil?.version, 1);
  });
});

describe("RF-TAL-15: el cupo de la persona y los 10 días", () => {
  it("RF-TAL-15: la postulación vence a los días de la política vigente y ocupa cupo mientras tanto", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(0));
    const f = await fila(id);
    assert.strictEqual(f?.dias, 10);
    assert.isTrue(f?.ocupa);
    const cupo = await enPersona(
      db,
      cuenta,
      async () =>
        (
          await db.query<{ cupo: number; ocupadas: number; se_libera_en: string | null }>(
            "select * from empleo.mi_cupo('XA')",
          )
        ).rows[0],
    );
    assert.strictEqual(cupo?.cupo, 12);
    assert.strictEqual(cupo?.ocupadas, 1);
    assert.isNotNull(cupo?.se_libera_en);
  });

  it("RF-TAL-15: con el cupo lleno no postula, y se le dice cuándo se libera; al vencer, vuelve a poder sin que corra ningún trabajo", async () => {
    // Un cupo de uno para el país de prueba: una fila de la política que manda sobre la de todo país.
    await db.exec(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.cupo_de_postulaciones', '2000-01-01', 1, 'prueba')",
    );
    try {
      const cuenta = await personaConPerfil(db);
      const primera = await postularComo(db, cuenta, aviso(1));
      const { opcion, version } = await opcionDe(db, aviso(2));
      const params = [crypto.randomUUID(), opcion, version, await consentimiento(db)];
      let detalle: string | undefined;
      await enPersona(db, cuenta, async () => {
        await db.exec("savepoint s");
        try {
          await db.query(postularSql, params);
          assert.fail("postuló con el cupo lleno");
        } catch (e) {
          await db.exec("rollback to savepoint s");
          assert.strictEqual((e as { code?: string }).code, "CV061");
          detalle = (e as { detail?: string }).detail;
        }
      });
      const vence = (
        await db.query<{ v: string }>(
          "select to_char(vence_en at time zone 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS') as v from empleo.postulacion where id = $1",
          [primera],
        )
      ).rows[0]?.v as string;
      assert.include(detalle ?? "", vence, "no dice cuándo se libera");

      // Pasan los días: la fecha de vencimiento queda atrás, y nada más cambia.
      await db.query(
        "update empleo.postulacion set enviada_en = now() - interval '11 days', vence_en = now() - interval '1 day' where id = $1",
        [primera],
      );
      assert.strictEqual(await intento(cuenta, postularSql, params), null);
      assert.strictEqual((await fila(primera))?.situacion, "enviada");
    } finally {
      await db.exec(
        "update empleo.politica set estado = 'eliminado' where pais_codigo = 'XA' and clave = 'talento.cupo_de_postulaciones'",
      );
    }
  });

  it("RF-TAL-15: sin un valor vigente de la política no se postula (CV070)", async () => {
    const cuenta = await personaConPerfil(db);
    const { opcion, version } = await opcionDe(db, aviso(3));
    const c = await consentimiento(db);
    await db.exec("begin");
    try {
      await db.exec(
        "update empleo.politica set estado = 'inactivo' where clave = 'talento.dias_sin_respuesta'",
      );
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      assert.strictEqual(
        await codigoDeError(db, postularSql, [crypto.randomUUID(), opcion, version, c]),
        "CV070",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-09: mis postulaciones y retirar", () => {
  it("RF-TAL-09: una persona no ve la postulación de otra, ni por su número ni leyendo la tabla", async () => {
    const a = await personaConPerfil(db);
    const b = await personaConPerfil(db);
    const deB = await postularComo(db, b, aviso(0));
    await postularComo(db, a, aviso(0));
    const r = await enPersona(db, a, async () => ({
      codigo: await codigoDeError(db, "select empleo.mi_postulacion($1)", [deB]),
      directo: (
        await db.query<{ n: number }>(
          "select count(*)::int as n from empleo.postulacion where id = $1",
          [deB],
        )
      ).rows[0]?.n,
      eventos: (
        await db.query<{ n: number }>(
          "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1",
          [deB],
        )
      ).rows[0]?.n,
      mias: (await db.query<{ cuenta: string }>("select * from empleo.mis_postulaciones()")).rows
        .length,
    }));
    assert.deepStrictEqual(r, { codigo: "CV043", directo: 0, eventos: 0, mias: 1 });
  });

  it("RF-TAL-09: la persona ve en qué va su postulación, con su línea de tiempo", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(1));
    const p = await enPersona(
      db,
      cuenta,
      async () =>
        (
          await db.query<{ p: Record<string, unknown> }>("select empleo.mi_postulacion($1) as p", [
            id,
          ])
        ).rows[0]?.p,
    );
    assert.strictEqual(p?.situacion, "enviada");
    assert.strictEqual(p?.puesto, "Ayudante de cocina");
    assert.deepStrictEqual(
      ((p?.eventos ?? []) as { hacia: string }[]).map((e) => e.hacia),
      ["enviada"],
    );
    assert.notProperty(p ?? {}, "cuentaId");
  });

  it("RF-TAL-09: retirar vacía la copia, deja el paso en la línea de tiempo y libera el cupo", async () => {
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso(3));
    const s = await enPersona(
      db,
      cuenta,
      async () =>
        (
          await db.query<{ s: string }>(
            "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista') as s",
            [crypto.randomUUID(), id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "retirada");
    const f = await fila(id);
    assert.strictEqual(f?.situacion, "retirada");
    assert.isNull(f?.copia);
    assert.isNull(f?.celular_enviado);
    const eventos = await db.query<{ hacia: string }>(
      "select hacia from empleo.postulacion_evento where postulacion_id = $1 order by ocurrido_en, creado_en",
      [id],
    );
    assert.deepStrictEqual(
      eventos.rows.map((e) => e.hacia),
      ["enviada", "retirada"],
    );
  });

  it("RF-TAL-09: una persona no retira la postulación de otra (CV043)", async () => {
    const a = await personaConPerfil(db);
    const b = await personaConPerfil(db);
    const deB = await postularComo(db, b, aviso(2));
    assert.strictEqual(
      await intento(
        a,
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), deB],
      ),
      "CV043",
    );
    assert.strictEqual((await fila(deB))?.situacion, "enviada");
  });
});

describe("RF-TAL-16: retirar con su núcleo, como al restaurar una copia", () => {
  const retirarDe = (c: { cuenta: string; id: string }) =>
    conSuNucleo<string>(db, "(empleo.retirar_postulacion_de($1, $2, null)).como_quedo", [
      c.cuenta,
      c.id,
    ]);

  it("RF-TAL-16: deja lo mismo que la puerta: la copia, el celular y la conversación vacíos, y la cita cancelada", async () => {
    const conConversacion = async () => {
      const c = await postulacionCon(db, t);
      await enNegocio(db, c.g, async () => {
        await db.query(
          "select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, 'Hola')",
          [c.id],
        );
        await proponer(db, c.id);
      });
      return c;
    };
    const [conPuerta, conNucleo] = [await conConversacion(), await conConversacion()];
    await retirarse(db, conPuerta.cuenta, conPuerta.id);
    assert.strictEqual(await retirarDe(conNucleo), "retirada");
    const quedo = await comoQuedo(db, conNucleo.id);
    assert.deepStrictEqual(quedo, await comoQuedo(db, conPuerta.id));
    assert.deepInclude(quedo as object, {
      postulacion: ["retirada", true, true, true, "activo"],
      entrevistas: [["cancelada", "persona", false]],
      mensajes: [["negocio", true, true, "eliminado"]],
      para_repetir: [["escribir_mensaje", true, true]],
      accesos: [
        ["entrevista", "cancelada_por_persona"],
        ["postulacion", "retirada"],
      ],
    });
    // Ya no hay qué retirar: no cambia nada y lo dice. Tampoco si no es suya.
    assert.isNull(await retirarDe(conNucleo));
    assert.isNull(
      await retirarDe({ cuenta: conNucleo.cuenta, id: (await postulacionCon(db, t)).id }),
    );
    assert.deepStrictEqual(await comoQuedo(db, conNucleo.id), quedo);
  });

  it("RF-TAL-08: si ya no está como la vio, no la toca y dice cómo está, con la misma lectura con que la retiraría", async () => {
    const c = await postulacionCon(db, t);
    const antes = await comoQuedo(db, c.id);
    const desde = (situacion: string) =>
      conSuNucleo<unknown>(
        db,
        "(select jsonb_build_array(r.hecha, r.como_quedo) from empleo.retirar_postulacion_de($1, $2, $3) r)",
        [c.cuenta, c.id, situacion],
      );
    assert.deepStrictEqual(await desde("no_seleccionada"), [false, "me_interesa"]);
    assert.deepStrictEqual(await comoQuedo(db, c.id), antes);
    assert.deepStrictEqual(await desde("me_interesa"), [true, "retirada"]);
  });

  it("RF-TAL-16: la de un aviso que ya terminó conserva cómo terminó, y sale de su lista, como con la puerta", async () => {
    const vencida = async () => {
      const g = await negocioNuevo(db);
      const suyo = await avisoVisible(db, g, t);
      const cuenta = await personaConPerfil(db);
      const id = await postularComo(db, cuenta, suyo);
      await db.query(
        "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
        [suyo],
      );
      return { cuenta, id };
    };
    const [conPuerta, conNucleo] = [await vencida(), await vencida()];
    await retirarse(db, conPuerta.cuenta, conPuerta.id);
    assert.strictEqual(await retirarDe(conNucleo), "aviso_vencido");
    assert.deepStrictEqual(await comoQuedo(db, conNucleo.id), await comoQuedo(db, conPuerta.id));
    assert.isNull(await retirarDe(conNucleo));
  });
});
