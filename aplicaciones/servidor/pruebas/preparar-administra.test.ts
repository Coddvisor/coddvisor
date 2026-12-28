// R44, T18 (RF-TAL-06, RF-TAL-52): «Preparar la base de Talento» nombra a quien
// administra. Es la primera persona del equipo con ese rol: hoy nadie puede abrir
// el panel para nombrarla, así que sale de un secreto y del flujo revisado.
//
// Si ya revisaba, su lugar se cierra y se abre el de administrar, en una sola
// transacción. Repetirlo no cambia nada, queda anotado en el historial sin decir
// que lo hizo una cuenta, y ningún correo sale en lo que dice la corrida.
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { type Ejecutor, leerEntornoDePreparar, prepararCuentas } from "../src/preparar-talento.ts";

const REF = "abcdefghijklmnopqrst";
const BUEN_ENTORNO = {
  TALENTO_MIGRAR_CONEXION: `postgresql://postgres.${REF}:x@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`,
  TALENTO_SUPABASE_PROYECTO: REF,
};

let db: PGlite;
const dicho: string[] = [];
const informar = (l: string) => dicho.push(l);

function ejecutorDe(pg: PGlite): Ejecutor {
  return {
    async consultar(sql, params = []) {
      const r = await pg.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await pg.exec(guion);
      } catch (e) {
        await pg.exec("rollback");
        throw e;
      }
    },
  };
}

const preparar = (pedido: { cola?: string; administra?: string }) =>
  prepararCuentas(ejecutorDe(db), { invitadas: [], ...pedido }, informar);

/** Una cuenta que ya entró con Google. Devuelve su id. */
async function cuenta(correo: string, situacion = "activa"): Promise<string> {
  await prepararCuentas(ejecutorDe(db), { invitadas: [correo] }, () => {});
  const r = await db.query<{ id: string }>(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado, situacion) values (gen_random_uuid(), 'Persona de Prueba', $1, true, $2) returning id",
    [correo, situacion],
  );
  return r.rows[0]?.id as string;
}

/** Un lugar en el equipo de ayer, como los que ya están en la base. */
const lugar = (cuentaId: string, rol: string, sistema = "talento", hasta: string | null = null) =>
  db.query(
    `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
       values (nucleo.uuid_nuevo(), $1, $2, now() - interval '1 day', $4::timestamptz, $3, 'piso')`,
    [cuentaId, rol, sistema, hasta],
  );

interface Lugar {
  rol: string;
  origen: string;
  estado: string;
  desde: string;
  hasta: string | null;
  version: number;
}
const lugares = async (cuentaId: string) =>
  (
    await db.query<Lugar>(
      `select rol_del_equipo as rol, origen, estado, vigente_desde::text as desde, vigente_hasta::text as hasta, version
         from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' order by vigente_desde, creado_en`,
      [cuentaId],
    )
  ).rows;
const abiertos = async (cuentaId: string) =>
  (await lugares(cuentaId))
    .filter((l) => l.estado === "activo" && l.hasta === null)
    .map((l) => [l.rol, l.origen]);
const anotados = async (cuentaId: string) =>
  (
    await db.query(
      "select sistema, origen, tipo, actor_id, rol_antes, rol_despues from control.cambio_del_equipo where cuenta_id = $1 order by creado_en, id",
      [cuentaId],
    )
  ).rows;

beforeAll(async () => {
  db = await baseMigrada();
}, 120_000);
afterAll(async () => {
  await db?.close();
});

describe("R44: de dónde sale quien administra", () => {
  const falla = (valor: string) => {
    try {
      leerEntornoDePreparar({ ...BUEN_ENTORNO, TALENTO_CORREO_ADMINISTRA: valor }, []);
    } catch (e) {
      return (e as Error).message;
    }
    throw new Error("debió fallar y no falló");
  };

  it("RF-TAL-06: lee un solo correo, en minúsculas; sin el secreto no nombra a nadie", () => {
    const con = (valor?: string) =>
      leerEntornoDePreparar({ ...BUEN_ENTORNO, TALENTO_CORREO_ADMINISTRA: valor }, []).administra;
    assert.strictEqual(con(" Marta@Example.com "), "marta@example.com");
    assert.isUndefined(con(""));
    assert.isUndefined(con());
  });

  it("RF-TAL-06: dos correos, o uno mal escrito, detienen todo sin repetirlos", () => {
    const dos = falla("marta@example.com, luis@example.com");
    assert.match(dos, /TALENTO_CORREO_ADMINISTRA lleva un solo correo.*No se tocó la base/);
    assert.notMatch(dos, /@/);
    const mal = falla("no-es-un-correo");
    assert.match(mal, /TALENTO_CORREO_ADMINISTRA/);
    assert.notInclude(mal, "no-es-un-correo");
  });
});

describe("R44: el flujo nombra a quien administra", () => {
  it("RF-TAL-06: si todavía no entró, queda invitada y espera, sin lugar ni nada anotado", async () => {
    const correo = "espera@example.com";
    const r = await preparar({ administra: correo });
    assert.strictEqual(r.administra, "espera");
    assert.strictEqual(r.nuevas, 1);
    const altas = await db.query(
      "select 1 from control.alta_permitida where correo = $1 and estado = 'activo' and vigente_hasta is null",
      [correo],
    );
    assert.lengthOf(altas.rows, 1);
    // Entra con Google, y la segunda corrida le da su lugar.
    const id = await cuenta(correo);
    assert.strictEqual((await preparar({ administra: correo })).administra, "nombrada");
    assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]]);
    assert.deepStrictEqual(await anotados(id), [
      {
        sistema: "talento",
        origen: "flujo",
        tipo: "acceso_dado",
        actor_id: null,
        rol_antes: null,
        rol_despues: "administrador",
      },
    ]);
  });

  it("RF-TAL-06: quien revisaba pasa a administrar: se cierra un lugar y se abre el otro, en el mismo instante, y queda anotado", async () => {
    const correo = "marta@example.com";
    const id = await cuenta(correo);
    await lugar(id, "revisor");
    assert.strictEqual((await preparar({ administra: correo })).administra, "nombrada");
    const [antes, ahora, ...mas] = await lugares(id);
    assert.lengthOf(mas, 0);
    assert.strictEqual(antes?.rol, "revisor");
    assert.strictEqual(antes?.estado, "activo", "lo que fue, fue: se cierra, no se elimina");
    assert.isNotNull(antes?.hasta);
    assert.strictEqual(antes?.hasta, ahora?.desde, "sin un hueco sin rol ni un cruce");
    assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]]);
    assert.deepStrictEqual(await anotados(id), [
      {
        sistema: "talento",
        origen: "flujo",
        tipo: "rol_cambiado",
        actor_id: null,
        rol_antes: "revisor",
        rol_despues: "administrador",
      },
    ]);

    // Repetirlo no cambia nada.
    const como = [await lugares(id), await anotados(id)];
    const otra = await preparar({ administra: correo });
    assert.deepStrictEqual([otra.administra, otra.nuevas], ["ya", 0]);
    assert.deepStrictEqual([await lugares(id), await anotados(id)], como);
  });

  it("RF-TAL-06: si es también quien atiende la cola, queda solo como quien administra, que la lee", async () => {
    const correo = "las-dos@example.com";
    const id = await cuenta(correo);
    const r = await preparar({ administra: correo, cola: correo });
    assert.deepStrictEqual([r.administra, r.cola], ["nombrada", "atendida"]);
    assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]]);
    assert.lengthOf(await lugares(id), 1);
  });

  it("RF-TAL-06: a quien ya administraba por el panel lo deja en el piso, que desde el panel no se mueve", async () => {
    const correo = "del-panel@example.com";
    const id = await cuenta(correo);
    await lugar(id, "administrador", "talento", null);
    await db.exec(`begin;
      update control.equipo_coddvisor set vigente_hasta = now() - interval '1 minute' where cuenta_id = '${id}';
      insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
        select nucleo.uuid_nuevo(), cuenta_id, 'administrador', now() - interval '1 minute', 'talento', 'panel', id
          from control.equipo_coddvisor where cuenta_id = '${id}';
      commit;`);
    assert.deepStrictEqual(await abiertos(id), [["administrador", "panel"]]);
    assert.strictEqual((await preparar({ administra: correo })).administra, "nombrada");
    assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]]);
    assert.deepInclude((await anotados(id))[0], {
      tipo: "acceso_fijado",
      rol_antes: "administrador",
      rol_despues: "administrador",
    });
    assert.strictEqual((await preparar({ administra: correo })).administra, "ya");
  });

  it("RF-TAL-06: un lugar con fecha de fin, o que empieza después, no estorba", async () => {
    const vence = await cuenta("vence@example.com");
    await lugar(vence, "revisor", "talento", "2999-01-01");
    const empieza = await cuenta("empieza@example.com");
    await db.query(
      `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
         values (nucleo.uuid_nuevo(), $1, 'revisor', now() + interval '1 day', 'talento', 'piso')`,
      [empieza],
    );
    for (const [id, correo] of [
      [vence, "vence@example.com"],
      [empieza, "empieza@example.com"],
    ] as const) {
      assert.strictEqual((await preparar({ administra: correo })).administra, "nombrada", correo);
      assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]], correo);
      assert.strictEqual((await preparar({ administra: correo })).administra, "ya", correo);
    }
    // El que no llegó a empezar no era su rol todavía.
    assert.deepInclude((await anotados(empieza))[0], { tipo: "acceso_dado", rol_antes: null });
  });

  it("RF-TAL-06: solo toca su lugar en Talento, no el de otro sistema", async () => {
    const correo = "dos-sistemas@example.com";
    const id = await cuenta(correo);
    await db.exec(`begin;
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo', 'cifras', timestamptz '2026-12-01 00:00:00+00');
      commit;`);
    await lugar(id, "de_ensayo", "sistema");
    await preparar({ administra: correo });
    const fuera = await db.query<{ hasta: string | null; version: number }>(
      "select vigente_hasta as hasta, version from control.equipo_coddvisor where cuenta_id = $1 and sistema <> 'talento'",
      [id],
    );
    assert.deepStrictEqual(fuera.rows, [{ hasta: null, version: 1 }]);
  });

  it("RF-TAL-06: una cuenta suspendida no recibe el lugar ni se dice que sí", async () => {
    const correo = "suspendida@example.com";
    const id = await cuenta(correo, "suspendida");
    await lugar(id, "revisor");
    assert.strictEqual((await preparar({ administra: correo })).administra, "no_activa");
    assert.deepStrictEqual(await abiertos(id), [["revisor", "piso"]]);
    assert.lengthOf(await anotados(id), 0);
  });

  it("RF-TAL-06: a quien ya administra y está suspendida no le dice que no tiene su lugar", async () => {
    const correo = "suspendida-despues@example.com";
    const id = await cuenta(correo);
    await preparar({ administra: correo });
    await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [id]);
    const antes = dicho.length;
    assert.strictEqual((await preparar({ administra: correo })).administra, "no_activa");
    assert.match(dicho.slice(antes).join(" "), /no está activa.*su lugar no se tocó/);
    assert.deepStrictEqual(await abiertos(id), [["administrador", "piso"]]);
  });

  it("RF-TAL-06: lo que su lugar exigía del segundo paso sigue igual al pasar a administrar", async () => {
    const correo = "estricta@example.com";
    const id = await cuenta(correo);
    await lugar(id, "revisor");
    await db.query(
      "update control.equipo_coddvisor set horas_del_segundo_paso = 1, intentos_del_segundo_paso = 3, minutos_de_bloqueo = 60 where cuenta_id = $1",
      [id],
    );
    const ajuste = async () =>
      (await db.query("select * from identidad.ajuste_del_segundo_paso($1)", [id])).rows[0];
    const antes = await ajuste();
    await preparar({ administra: correo });
    assert.deepStrictEqual(await ajuste(), antes);
  });

  it("RF-TAL-06: si administrar ya no lee la cola, no dice que la cola sigue atendida", async () => {
    const correo = "sin-cola@example.com";
    await lugar(await cuenta(correo), "revisor");
    const parte = (hasta: string) =>
      db.exec(
        `update control.parte_del_rol_del_equipo set vigente_hasta = ${hasta} where rol_codigo = 'administrador' and parte = 'cola'`,
      );
    await parte("now()");
    try {
      assert.strictEqual((await preparar({ administra: correo, cola: correo })).cola, "otro_rol");
    } finally {
      await parte("null");
    }
  });

  it("RF-TAL-06: con el rol de administrar vencido se detiene, y no cierra el lugar que servía", async () => {
    const correo = "rol-vencido@example.com";
    const id = await cuenta(correo);
    await lugar(id, "revisor");
    const rol = (hasta: string) =>
      db.exec(
        `update control.rol_del_equipo set vigente_hasta = ${hasta} where codigo = 'administrador'`,
      );
    await rol("now()");
    let mensaje = "";
    try {
      await preparar({ administra: correo });
    } catch (e) {
      mensaje = (e as Error).message;
    } finally {
      await rol("null");
    }
    assert.match(mensaje, /No se tocó la base/);
    assert.deepStrictEqual(await abiertos(id), [["revisor", "piso"]]);
  });

  it("RF-TAL-52, RF-TAL-01: a quien solo tenía el alta de una invitación, que se acaba con ella, le da una propia", async () => {
    const correo = "con-invitacion@example.com";
    await db.query(
      "insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta) values (gen_random_uuid(), $1, now(), now() + interval '7 days')",
      [correo],
    );
    for (let vez = 0; vez < 2; vez++) await preparar({ administra: correo });
    const { rows } = await db.query(
      "select vigente_hasta from control.alta_permitida where correo = $1 and vigente_hasta is null",
      [correo],
    );
    assert.lengthOf(rows, 1, "sin fecha de fin, y una sola");
  });

  it("RF-TAL-52: entero o nada: si algo falla al final, sigue revisando y no queda anotado", async () => {
    const correo = "a-medias@example.com";
    const id = await cuenta(correo);
    await lugar(id, "revisor");
    const e = ejecutorDe(db);
    let mensaje = "";
    try {
      await prepararCuentas(
        { ...e, aplicar: (g) => e.aplicar(g.replace("commit;", "select 1/0;\ncommit;")) },
        { invitadas: [], administra: correo },
        informar,
      );
    } catch (error) {
      mensaje = (error as Error).message;
    }
    assert.match(mensaje, /se deshizo entera/);
    assert.notMatch(mensaje, /@/);
    assert.deepStrictEqual(await abiertos(id), [["revisor", "piso"]]);
    assert.lengthOf(await anotados(id), 0);
  });

  it("RF-TAL-06: si el rol ya no ve quiénes forman el equipo, se detiene antes de tocar nada", async () => {
    const correo = "sin-parte@example.com";
    await db.exec(
      "update control.parte_del_rol_del_equipo set vigente_hasta = now() where rol_codigo = 'administrador' and parte = 'quienes'",
    );
    let mensaje = "";
    try {
      await preparar({ administra: correo });
    } catch (e) {
      mensaje = (e as Error).message;
    } finally {
      await db.exec(
        "update control.parte_del_rol_del_equipo set vigente_hasta = null where rol_codigo = 'administrador' and parte = 'quienes'",
      );
    }
    assert.match(mensaje, /administrador.*No se tocó la base/);
    const altas = await db.query("select 1 from control.alta_permitida where correo = $1", [
      correo,
    ]);
    assert.lengthOf(altas.rows, 0);
  });
});

describe("R44: lo que dice la corrida", () => {
  it("RF-TAL-06: no manda a retirar de la cola a quien administra, y avisa si otra persona del piso sigue administrando", async () => {
    // Una base aparte: aquí se cuentan personas.
    const aparte = await baseMigrada();
    const previa = db;
    db = aparte;
    try {
      const rosa = await cuenta("rosa@example.com");
      await cuenta("sofia@example.com");
      await cuenta("tania@example.com");
      await lugar(rosa, "revisor");
      const pedir = async (administra: string) => {
        const lineas: string[] = [];
        await prepararCuentas(
          ejecutorDe(db),
          { invitadas: [], cola: "rosa@example.com", administra },
          (l) => lineas.push(l),
        );
        dicho.push(...lineas);
        return lineas.join("\n");
      };
      const primera = await pedir("sofia@example.com");
      assert.notMatch(primera, /más con lugar para leer la cola/);
      assert.notMatch(primera, /más que administran/);
      // El secreto cambia de persona: la de antes no se retira en silencio.
      assert.match(await pedir("tania@example.com"), /1 cuenta\(s\) más que administran/);
    } finally {
      db = previa;
      await aparte.close();
    }
  }, 120_000);

  // pg_stat_statements cambia por «$1» los valores de un insert o un select, pero
  // guarda tal cual el texto de un bloque «do», y olvidar a la persona no llega ahí.
  it("RNF-PRI-06: el correo no va escrito dentro del bloque, que la base guarda en sus estadísticas", async () => {
    const e = ejecutorDe(db);
    let guion = "";
    await prepararCuentas(
      {
        ...e,
        aplicar: (g) => {
          guion = g;
          return e.aplicar(g);
        },
      },
      { invitadas: [], administra: "estadisticas@example.com" },
      informar,
    );
    const bloques = guion.match(/^do (\$\w*\$)[\s\S]*?\1;/gm) ?? [];
    assert.lengthOf(bloques, 1);
    assert.include(guion, "estadisticas@example.com");
    for (const b of bloques) assert.notInclude(b, "@");
  });

  it("RF-TAL-06: ningún correo ni nombre sale en el registro", () => {
    assert.isAbove(dicho.length, 0);
    for (const l of dicho) assert.notMatch(l, /@|Persona de Prueba/);
  });
});
