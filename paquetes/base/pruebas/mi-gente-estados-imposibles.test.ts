// RF-TAL-64 (R57, revisión adversaria de la solicitud 1): estados de Mi gente que nunca deberían existir,
// escritos como quien migra: los cuida la base, venga de la puerta que venga.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { aceptarla, comoEsta, guardarEnMiGente, preguntar } from "./mi-gente.ts";
import {
  avisoVisible,
  bloquear,
  type Caso,
  type Equipo,
  enPersona,
  equipo,
  postulacionCon,
  resumen,
  retirarAviso,
  retirarse,
  sembrarTalento,
  volverAPublicar,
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
const caso = () => postulacionCon(db, t, "para_la_proxima");
const INSERTA = `insert into empleo.mi_gente (id, postulacion_id, establecimiento_id, puesto, origen, preguntada_en, responder_hasta)
  values (nucleo.uuid_nuevo(), $1, $2, 'Otro', 'para_la_proxima', now(), now() + interval '30 days')`;
const INVITA =
  "insert into empleo.llamado (id, mi_gente_id, aviso_publicado_id, llamada_en) values (nucleo.uuid_nuevo(), $1, $2, now())";
const rechaza = async (sql: string, p: unknown[], que: string) =>
  assert.isNotNull(await codigoDeError(db, sql, p), `la base lo aceptó: ${que}`);
const dentro = (fn: () => Promise<void>) => enTransaccion(db, fn);

/** Una vuelta de noche. */
async function vuelta(lote = 100) {
  await db.exec("begin; set local role coddvisor_trabajos");
  try {
    const r = await db.query<{ v: Record<string, number> }>(
      "select empleo.trabajo_anonimizar_vencidos($1, null, false) as v",
      [lote],
    );
    await db.exec("commit");
    return r.rows[0]?.v as Record<string, number>;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("RF-TAL-64: el llamado", () => {
  it("RF-TAL-64: no invita al aviso de otro negocio", async () => {
    const [a, b] = [await caso(), await caso()];
    await dentro(async () => {
      await rechaza(INVITA, [await guardarEnMiGente(db, a), b.aviso], "aviso ajeno");
    });
  });
  it("RF-TAL-64: no invita a quien ya venció por su fecha", async () => {
    const a = await caso();
    const otro = await avisoVisible(db, a.g, t);
    await dentro(async () => {
      const id = await preguntar(db, a, 400);
      await aceptarla(db, id, 13);
      await rechaza(INVITA, [id, otro], "permiso vencido");
    });
  });
});

describe("RF-TAL-64: la pregunta y el permiso", () => {
  it("RF-TAL-64: el local y el puesto son los del aviso, diga lo que diga quien pregunta", async () => {
    const [a, b] = [await caso(), await caso()];
    await dentro(async () => {
      await db.query(INSERTA, [a.id, b.g.local]);
      assert.deepStrictEqual(
        (
          await db.query(
            "select establecimiento_id, puesto from empleo.mi_gente where postulacion_id = $1",
            [a.id],
          )
        ).rows,
        [{ establecimiento_id: a.g.local, puesto: "Ayudante de cocina" }],
      );
    });
  });
  it("RF-TAL-64: no se acepta después de responder_hasta", async () => {
    const a = await caso();
    await dentro(async () => {
      const id = await preguntar(db, a, 31);
      await rechaza(
        "update empleo.mi_gente set situacion='guardada', nombre='R', permiso_numero=1, aceptada_en=now(), vence_en=now()+interval '1 year' where id=$1",
        [id],
        "tarde",
      );
    });
  });
  it("RF-TAL-64: el nombre guardado no cambia sin otro permiso", async () => {
    const a = await caso();
    await dentro(async () => {
      const id = await guardarEnMiGente(db, a);
      await rechaza(
        "update empleo.mi_gente set nombre='Otra Persona' where id=$1",
        [id],
        "nombre cambiado",
      );
    });
  });
  it("RF-TAL-64: una pregunta por postulación, aunque se le quite la postulación a la fila", async () => {
    const a = await caso();
    await dentro(async () => {
      const id = await preguntar(db, a);
      await db.query("select empleo.sacar_de_mi_gente(array[$1::uuid])", [id]);
      const quitar = await codigoDeError(
        db,
        "update empleo.mi_gente set postulacion_id=null where id=$1",
        [id],
      );
      const otra = await codigoDeError(db, INSERTA, [a.id, a.g.local]);
      assert.isFalse(
        quitar === null && otra === null,
        "se le volvió a preguntar por la misma postulación",
      );
    });
  });
  it("RF-TAL-64: lo olvidado ya no cambia", async () => {
    const a = await caso();
    await dentro(async () => {
      const id = await guardarEnMiGente(db, a);
      await db.query(
        "update empleo.mi_gente set cuenta_id=null, situacion='olvidada', nombre=null, puesto=null, postulacion_id=null, terminada_en=now(), olvidado_en=now(), estado='eliminado' where id=$1",
        [id],
      );
      await rechaza(
        "update empleo.mi_gente set terminada_en=now()-interval '1 day', vence_en=now()+interval '2 years' where id=$1",
        [id],
        "olvidada editada",
      );
    });
  });
  it("RF-TAL-64: nunca hay una fila sin cuenta y activa, ni con cuenta y olvidada", async () => {
    const a = await caso();
    await dentro(async () => {
      const id = await guardarEnMiGente(db, a);
      await rechaza("update empleo.mi_gente set cuenta_id=null where id=$1", [id], "sin cuenta");
      await rechaza(
        "update empleo.mi_gente set situacion='olvidada', nombre=null, terminada_en=now(), olvidado_en=now(), estado='eliminado' where id=$1",
        [id],
        "olvidada con cuenta",
      );
      await rechaza(
        "update empleo.mi_gente set estado='eliminado' where id=$1",
        [id],
        "guardada eliminada",
      );
    });
  });
  it("RF-TAL-64: una postulación que no existe u olvidada no se pregunta", async () => {
    const a = await caso();
    await enPersona(db, a.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await dentro(async () => {
      await rechaza(INSERTA, [a.id, a.g.local], "olvidada");
      await rechaza(INSERTA, [null, a.g.local], "sin postulación");
      await rechaza(INSERTA, [crypto.randomUUID(), a.g.local], "inexistente");
    });
  });
});

describe("RF-TAL-64: las políticas y el catálogo", () => {
  const POL =
    "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), null, $1, $2, $3, 'x')";
  it("RF-TAL-64: se rechazan 1000 días para renovar para un permiso de 12 meses", () =>
    dentro(() =>
      rechaza(POL, ["talento.dias_para_renovar_mi_gente", "2027-01-01", 1000], "renovar 1000 días"),
    ));
  it("RF-TAL-64: se rechaza una pregunta abierta 1000 días", () =>
    dentro(() =>
      rechaza(
        POL,
        ["talento.dias_para_responder_mi_gente", "2027-01-01", 1000],
        "responder 1000 días",
      ),
    ));
  it("RF-TAL-64: se rechaza una versión del permiso sin clave de texto", () =>
    dentro(() =>
      rechaza(
        "insert into empleo.permiso_de_mi_gente (numero, clave_de_texto, vigente_desde) values (2, $1, now())",
        [""],
        "clave vacía",
      ),
    ));
});

describe("RF-TAL-64: los caminos con puerta", () => {
  it("RF-TAL-64: lote de a uno: termina, sin quedar nada vencido", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) ids.push(await preguntar(db, await caso(), 31));
    let n = 0;
    while ((await vuelta(1)).gente && n++ < 20);
    assert.isBelow(n, 20);
    for (const id of ids) assert.strictEqual((await comoEsta(db, id))?.situacion, "vencida");
  });
  it("RF-TAL-64: bloquear dos veces y retirarse después anota una sola salida", async () => {
    const a = await caso();
    const id = await guardarEnMiGente(db, a);
    await bloquear(db, a.cuenta, a.id);
    await bloquear(db, a.cuenta, a.id);
    await retirarse(db, a.cuenta, a.id);
    const r = await db.query(
      "select 1 from control.acceso_retirado where tipo='mi_gente' and resumen=$1",
      [resumen(id)],
    );
    assert.lengthOf(r.rows, 1);
  });
  it("RF-TAL-64: retirado, vuelto a publicar y aprobado: quien salió sigue fuera", async () => {
    const a = await caso();
    const id = await guardarEnMiGente(db, a);
    await retirarAviso(db, t, a.aviso);
    await volverAPublicar(db, a.g, t, a.aviso);
    assert.strictEqual((await comoEsta(db, id))?.situacion, "fuera");
  });
  it("RF-TAL-64: si algo falla después, retirarse se deshace entero", async () => {
    const a = await caso();
    const id = await guardarEnMiGente(db, a);
    await db.exec("begin");
    await db.query("select empleo.sacar_de_mi_gente(array[$1::uuid])", [id]);
    await db.exec("rollback");
    assert.strictEqual((await comoEsta(db, id))?.situacion, "guardada");
    const r = await db.query(
      "select 1 from control.acceso_retirado where tipo='mi_gente' and resumen=$1",
      [resumen(id)],
    );
    assert.lengthOf(r.rows, 0);
  });
});

describe("RF-TAL-64: restaurar", () => {
  const restaurar = async (l: unknown[]) =>
    (
      await db.query<{ tipo: string; aplicadas: number; ya_estaban: number; no_existian: number }>(
        "select * from empleo.volver_a_olvidar($1::jsonb)",
        [JSON.stringify(l)],
      )
    ).rows;
  const entrada = async (tipo: string, fila: string, como: string | null) => ({
    id: (await db.query<{ i: string }>("select nucleo.uuid_nuevo() i")).rows[0]?.i,
    tipo,
    huella: resumen(fila),
    como_quedo: como,
    dia: "2026-12-30",
  });
  const de = (r: Awaited<ReturnType<typeof restaurar>>) => {
    const x = r.find((f) => f.tipo === "mi_gente");
    return [x?.aplicadas, x?.ya_estaban, x?.no_existian];
  };
  it("RF-TAL-64: aplica una vez, repetida no cambia, y una desconocida no saca a nadie", async () => {
    const [a, b]: Caso[] = [await caso(), await caso()];
    const [x, y] = [await guardarEnMiGente(db, a as Caso), await guardarEnMiGente(db, b as Caso)];
    const e = await entrada("mi_gente", x, "fuera");
    const no = await entrada("mi_gente", crypto.randomUUID(), "fuera");
    assert.deepStrictEqual(de(await restaurar([e, no])), [1, 0, 1]);
    assert.deepStrictEqual(de(await restaurar([e, no])), [0, 2, 0]);
    assert.strictEqual((await comoEsta(db, x))?.situacion, "fuera");
    assert.strictEqual((await comoEsta(db, y))?.situacion, "guardada");
  });
  it("RF-TAL-64: con otro cómo quedó, CV420 y nada cambia", async () => {
    const x = await guardarEnMiGente(db, await caso());
    await dentro(async () => {
      for (const c of ["guardada", "", null]) {
        const e = await entrada("mi_gente", x, c);
        assert.strictEqual(
          await codigoDeError(db, "select * from empleo.volver_a_olvidar($1::jsonb)", [
            JSON.stringify([e]),
          ]),
          "CV420",
        );
      }
    });
    assert.strictEqual((await comoEsta(db, x))?.situacion, "guardada");
  });
  it("RF-TAL-64: bloqueo, postulación, Mi gente y olvido juntos, en cualquier orden y por partes, dan lo mismo", async () => {
    for (const orden of [
      [0, 1, 2, 3],
      [3, 2, 1, 0],
    ])
      for (const partes of [false, true]) {
        const a = await caso();
        const id = await guardarEnMiGente(db, a);
        const es = [
          await entrada("postulacion", a.id, "retirada"),
          await entrada("bloqueo", a.id, "bloqueado"),
          await entrada("mi_gente", id, "fuera"),
          await entrada("cuenta", a.cuenta, null),
        ];
        const l = orden.map((i) => es[i]);
        if (partes) for (const e of l) await restaurar([e]);
        else await restaurar(l);
        assert.deepInclude(await comoEsta(db, id), {
          situacion: "olvidada",
          nombre: null,
          cuenta: false,
        });
      }
  });
  it("RF-TAL-64: no deja dos anotaciones cuando la lista trae la postulación y su salida", async () => {
    const a = await caso();
    const id = await guardarEnMiGente(db, a);
    await restaurar([
      await entrada("postulacion", a.id, "retirada"),
      await entrada("mi_gente", id, "fuera"),
    ]);
    const r = await db.query(
      "select 1 from control.acceso_retirado where tipo='mi_gente' and resumen=$1",
      [resumen(id)],
    );
    assert.lengthOf(r.rows, 1);
  });
});
