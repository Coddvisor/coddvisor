// R11 de Talento: la puerta del negocio solo abre lo suyo (RF-TAL-10,
// RNF-SEG-01, BD-14). Una puerta del negocio que abre la puerta firmada y
// olvida su filtro recibe de la base solo lo de su negocio; la persona que la
// usa actúa como el negocio, no como persona; la puerta vale para el negocio
// con que se abrió; y la aplicación nunca ve más por una puerta abierta.
//
// Las puertas de prueba son como las de verdad: coddvisor_puertas_empleo es su
// dueño (nucleo.preparar_puerta) y la aplicación las llama con el contexto que
// abre el portero. Ninguna filtra por negocio: lo que reciben es lo que deja
// la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";
import {
  comoNegocio,
  comoPersona,
  type DosNegocios,
  dosNegocios,
  hastaLaEntrevista,
  type Postulante,
  postulante,
} from "./salida.ts";
import {
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  LLAVE,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let r: DosNegocios;
/** Integrante de A que también postuló a B y conversa con B. */
let rosa: { p: Postulante; id: string; mensaje: string };
/** Postuló a A y después se olvidó su cuenta. */
let olvidada: string;

/** Las seis tablas de la persona que usan las puertas del negocio. */
const DEL_NEGOCIO = [
  "postulacion",
  "mensaje",
  "entrevista",
  "postulacion_evento",
  "celular_visto",
  "bloqueo",
] as const;
/** Las tablas de la persona que ninguna puerta del negocio usa. */
const SOLO_DE_LA_PERSONA = ["perfil_postulante", "silencio", "operacion_de_persona"] as const;

/** Crea una puerta de prueba como quien migra, con su dueño de área, y se la da a la aplicación. */
async function puertaDePrueba(ddl: string, firma: string): Promise<void> {
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(ddl);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [firma]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(`grant execute on function ${firma} to coddvisor_app`);
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  r = await dosNegocios(db, t);

  // A también ve un celular, y su postulante silencia la conversación.
  await enNegocio(db, r.a, () =>
    db.query("select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [r.conEntrevista.id]),
  );
  await enPersona(db, r.conEntrevista.p.cuenta, () =>
    db.query("select empleo.silenciar_conversacion(gen_random_uuid(), $1, true)", [
      r.conEntrevista.id,
    ]),
  );
  // Alguien postula a A y lo bloquea.
  const bloquea = await postulante(db);
  const aA = await postularComo(db, bloquea.cuenta, r.avisoA);
  await enPersona(db, bloquea.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [aA]),
  );
  // Alguien postula a A y después pide que lo olviden.
  const seOlvida = await postulante(db);
  olvidada = await postularComo(db, seOlvida.cuenta, r.avisoA);
  await enPersona(db, seOlvida.cuenta, () =>
    db.query("select empleo.olvidar_persona(gen_random_uuid())"),
  );
  // Rosa es integrante de A y postuló a B, con quien conversa.
  const pRosa = await postulante(db);
  const membresia = crypto.randomUUID();
  await db.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [r.a.negocio, membresia, pRosa.cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'encargado')",
    [r.a.negocio, membresia],
  );
  rosa = { p: pRosa, ...(await hastaLaEntrevista(db, r.b, r.avisoB, pRosa)) };

  // Abre la puerta del negocio y lee una tabla entera, sin filtro.
  await puertaDePrueba(
    `create function empleo.prueba_ver(p_tabla text) returns setof uuid language plpgsql security definer
     set search_path = pg_catalog, pg_temp as $$
     begin
       perform nucleo.abrir_puerta('empleo.prueba_ver');
       return query execute pg_catalog.format('select id from empleo.%I', p_tabla);
       perform nucleo.cerrar_puerta();
     end $$`,
    "empleo.prueba_ver(text)",
  );
  // Abre la puerta, firma otro negocio y, si se pide, vuelve a abrirla.
  await puertaDePrueba(
    `create function empleo.prueba_cambiar(p_otro uuid, p_reabrir boolean) returns setof uuid language plpgsql
     security definer set search_path = pg_catalog, pg_temp as $$
     begin
       perform nucleo.abrir_puerta('empleo.prueba_cambiar');
       perform nucleo.firmar_contexto(p_otro, null);
       if p_reabrir then
         perform nucleo.abrir_puerta('empleo.prueba_cambiar');
       end if;
       return query select p.id from empleo.postulacion p;
       perform nucleo.cerrar_puerta();
     end $$`,
    "empleo.prueba_cambiar(uuid,boolean)",
  );
  // Abre sin negocio, firma un negocio y abre para él: manda la última apertura.
  await puertaDePrueba(
    `create function empleo.prueba_sin_y_con(p_negocio uuid) returns setof uuid language plpgsql
     security definer set search_path = pg_catalog, pg_temp as $$
     begin
       perform nucleo.abrir_puerta_sin_negocio('empleo.prueba_sin_y_con');
       perform nucleo.firmar_contexto(p_negocio, null);
       perform nucleo.abrir_puerta('empleo.prueba_sin_y_con');
       return query select p.id from empleo.postulacion p;
       perform nucleo.cerrar_puerta();
     end $$`,
    "empleo.prueba_sin_y_con(uuid)",
  );
  // Abre la puerta de una clase y cuenta cuántas veces se lee la firma en una
  // sola consulta a una tabla de la persona, con todas sus filas.
  await puertaDePrueba(
    `create function empleo.prueba_firmas(p_sin_negocio boolean, out filas bigint, out firmas bigint)
     language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
     declare
       v_antes bigint;
     begin
       if p_sin_negocio then
         perform nucleo.abrir_puerta_sin_negocio('empleo.prueba_firmas');
       else
         perform nucleo.abrir_puerta('empleo.prueba_firmas');
       end if;
       v_antes := coalesce(pg_catalog.pg_stat_get_xact_function_calls(
         'nucleo.firma_del_contexto(text)'::pg_catalog.regprocedure), 0);
       select pg_catalog.count(*) into filas from empleo.postulacion;
       firmas := coalesce(pg_catalog.pg_stat_get_xact_function_calls(
         'nucleo.firma_del_contexto(text)'::pg_catalog.regprocedure), 0) - v_antes;
       perform nucleo.cerrar_puerta();
     end $$`,
    "empleo.prueba_firmas(boolean)",
  );
  // Lee sin abrir: lo que deja la puerta que ya esté escrita en la transacción.
  await puertaDePrueba(
    `create function empleo.prueba_leer() returns setof uuid language sql security definer
     set search_path = pg_catalog, pg_temp as $$ select p.id from empleo.postulacion p $$`,
    "empleo.prueba_leer()",
  );
  // Abre la puerta, del negocio o sin negocio, y no la cierra.
  await puertaDePrueba(
    `create function empleo.prueba_sin_cerrar(p_sin_negocio boolean) returns text language plpgsql
     security definer set search_path = pg_catalog, pg_temp as $$
     begin
       if p_sin_negocio then
         perform nucleo.abrir_puerta_sin_negocio('empleo.prueba_sin_cerrar');
       else
         perform nucleo.abrir_puerta('empleo.prueba_sin_cerrar');
       end if;
       return pg_catalog.current_setting('coddvisor.puerta', true);
     end $$`,
    "empleo.prueba_sin_cerrar(boolean)",
  );
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Lo que es de un negocio en una tabla de la persona, leído sin la seguridad por fila. */
async function delNegocio(tabla: string, negocio: string): Promise<string[]> {
  const sql =
    tabla === "bloqueo"
      ? "select b.id from empleo.bloqueo b where b.negocio_id = $1"
      : tabla === "postulacion"
        ? `select p.id from empleo.postulacion p
             join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
            where d.negocio_id = $1`
        : `select h.id from empleo.${tabla} h
             join empleo.postulacion p on p.id = h.postulacion_id
             join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
            where d.negocio_id = $1`;
  return (await db.query<{ id: string }>(sql, [negocio])).rows.map((x) => x.id).sort();
}

async function ids(sql: string, params: unknown[] = []): Promise<string[]> {
  return (await db.query<{ id: string }>(sql, params)).rows.map((x) => x.id).sort();
}

/** Lo que recibe la puerta de prueba de una tabla, con el negocio abierto por la cuenta dada. */
function loQueVe(tabla: string, cuenta = r.a.cuenta): Promise<string[]> {
  return comoNegocio(db, { ...r.a, cuenta }, () =>
    ids("select x as id from empleo.prueba_ver($1) x", [tabla]),
  );
}

describe("RF-TAL-10: la puerta de un negocio que olvida su filtro recibe solo lo de ese negocio", () => {
  for (const tabla of DEL_NEGOCIO) {
    it(`RF-TAL-10: de empleo.${tabla}, la puerta de A recibe solo lo de A`, async () => {
      const deA = await delNegocio(tabla, r.a.negocio);
      const deB = await delNegocio(tabla, r.b.negocio);
      assert.isNotEmpty(deA, `A no tiene filas en ${tabla}: la prueba no prueba nada`);
      assert.isNotEmpty(deB, `B no tiene filas en ${tabla}: la prueba no prueba nada`);
      assert.deepEqual(await loQueVe(tabla), deA);
    });
  }

  it("RF-TAL-10: una postulación olvidada de A sigue a la vista de A, sin su cuenta", async () => {
    const vistas = await loQueVe("postulacion");
    assert.include(vistas, olvidada);
    const fila = await db.query<{ cuenta_id: string | null }>(
      "select cuenta_id from empleo.postulacion where id = $1",
      [olvidada],
    );
    assert.isNull(fila.rows[0]?.cuenta_id);
  });

  for (const tabla of SOLO_DE_LA_PERSONA) {
    it(`RNF-SEG-01: de empleo.${tabla}, la puerta de A no recibe nada`, async () => {
      const todas = await ids(`select id from empleo.${tabla}`);
      assert.isNotEmpty(todas, `no hay filas en ${tabla}: la prueba no prueba nada`);
      assert.deepEqual(await loQueVe(tabla), []);
    });
  }

  it("RNF-SEG-01: la puerta de A ve el bloqueo de una persona a A, y no su bloqueo a B", async () => {
    const vistos = await loQueVe("bloqueo");
    assert.deepEqual(vistos, await delNegocio("bloqueo", r.a.negocio));
    for (const id of await delNegocio("bloqueo", r.b.negocio)) assert.notInclude(vistos, id);
  });
});

describe("RF-TAL-10: dentro del negocio, solo el negocio", () => {
  it("RF-TAL-10: Rosa, integrante de A que postuló a B, no ve por la puerta de A su postulación a B ni su conversación con B", async () => {
    const postulaciones = await loQueVe("postulacion", rosa.p.cuenta);
    assert.notInclude(postulaciones, rosa.id);
    assert.deepEqual(postulaciones, await delNegocio("postulacion", r.a.negocio));
    const suyos = await ids("select id from empleo.mensaje where postulacion_id = $1", [rosa.id]);
    assert.isNotEmpty(suyos);
    const mensajes = await loQueVe("mensaje", rosa.p.cuenta);
    for (const id of suyos) assert.notInclude(mensajes, id);
  });
});

describe("RNF-SEG-01: la puerta vale para el negocio con que se abrió", () => {
  it("RNF-SEG-01: con la puerta de A abierta se firma B, y la puerta ya no deja ver nada", async () => {
    const vistas = await comoNegocio(db, r.a, () =>
      ids("select x as id from empleo.prueba_cambiar($1, false) x", [r.b.negocio]),
    );
    assert.deepEqual(vistas, []);
  });

  it("RNF-SEG-01: si se vuelve a abrir con B firmado, manda la última apertura: solo lo de B", async () => {
    const vistas = await comoNegocio(db, r.a, () =>
      ids("select x as id from empleo.prueba_cambiar($1, true) x", [r.b.negocio]),
    );
    assert.deepEqual(vistas, await delNegocio("postulacion", r.b.negocio));
  });

  it("RNF-SEG-01: abrir sin negocio y después para A deja ver solo lo de A", async () => {
    const vistas = await comoPersona(db, r.sinPostular.cuenta, () =>
      ids("select x as id from empleo.prueba_sin_y_con($1) x", [r.a.negocio]),
    );
    assert.deepEqual(vistas, await delNegocio("postulacion", r.a.negocio));
  });

  it("RNF-SEG-01: abrir para un negocio sin negocio firmado da CV098 y no deja nada abierto", async () => {
    await comoPersona(db, r.sinLeer.p.cuenta, async () => {
      assert.strictEqual(
        await codigoDeError(db, "select empleo.prueba_ver('postulacion')"),
        "CV098",
      );
      const puerta = await db.query<{ v: string | null }>(
        "select pg_catalog.current_setting('coddvisor.puerta', true) as v",
      );
      assert.include(["", null], puerta.rows[0]?.v ?? null);
      // Sin puerta, la persona sigue viendo lo suyo.
      assert.deepEqual(await ids("select id from empleo.postulacion"), [r.sinLeer.id]);
    });
  });
});

describe("RNF-SEG-01: la puerta firmada se lee una vez por consulta, como antes de R11", () => {
  for (const sinNegocio of [false, true]) {
    it(`RNF-SEG-01: por la puerta ${sinNegocio ? "sin negocio" : "del negocio"}, una consulta lee la firma una sola vez, con todas sus filas`, async () => {
      // La que lee el negocio firmado otra vez por cada consulta cuesta una firma más.
      const r0 = await enTransaccion(db, async () => {
        await db.exec("set local track_functions = 'all'");
        await comoRol(db, "coddvisor_app");
        await db.query("select portero.abrir_negocio($1, $2, $3)", [
          LLAVE,
          r.a.cuenta,
          r.a.negocio,
        ]);
        return (
          await db.query<{ filas: string; firmas: string }>(
            "select filas, firmas from empleo.prueba_firmas($1)",
            [sinNegocio],
          )
        ).rows[0];
      });
      assert.isAbove(Number(r0?.filas), 1);
      assert.strictEqual(Number(r0?.firmas), 1);
    });
  }
});

/**
 * El equipo retira el aviso reportado de B. Un disparador de prueba anota la
 * puerta abierta en cada entrevista que se cambia. Devuelve la resolución, lo
 * anotado y las entrevistas de A y de B antes y después. Con sinNegocio,
 * resolver_revision se cambia antes por una que abre sin negocio: el control.
 */
async function retirarElAvisoDeB(sinNegocio = false) {
  const entrevistas = async () =>
    (
      await db.query<{ id: string; negocio: string; situacion: string }>(
        `select e.id, e.negocio_id as negocio, e.situacion from empleo.entrevista e
          where e.negocio_id in ($1, $2) order by e.id`,
        [r.a.negocio, r.b.negocio],
      )
    ).rows;
  await db.exec("begin");
  try {
    const antes = await entrevistas();
    await comoRol(db, MIGRADOR);
    await db.exec(`
      create function empleo.prueba_anotar_puerta() returns trigger language plpgsql
      set search_path = pg_catalog, pg_temp as $$
      declare
        v text[] := pg_catalog.string_to_array(pg_catalog.current_setting('coddvisor.puerta', true), '|');
      begin
        perform pg_catalog.set_config('prueba.puertas',
          coalesce(pg_catalog.current_setting('prueba.puertas', true), '') || coalesce(v[2], '') || '|'
            || coalesce(v[3], '') || ';', true);
        return null;
      end $$;
      create trigger prueba_anotar_puerta after update on empleo.entrevista
        for each row execute function empleo.prueba_anotar_puerta();
    `);
    if (sinNegocio) {
      const def = (
        await db.query<{ d: string }>(
          "select pg_get_functiondef('empleo.resolver_revision(uuid, boolean, text, text)'::regprocedure) as d",
        )
      ).rows[0]?.d as string;
      const abre = "nucleo.abrir_puerta('empleo.resolver_revision')";
      assert.include(def, abre);
      await db.exec(
        def.replaceAll(abre, "nucleo.abrir_puerta_sin_negocio('empleo.resolver_revision')"),
      );
    }
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    const resolucion = (
      await db.query<{ r: string }>(
        "select empleo.resolver_revision($1, false, 'no_es_un_trabajo') as r",
        [r.caso],
      )
    ).rows[0]?.r;
    const anotadas = (
      await db.query<{ p: string | null }>(
        "select pg_catalog.current_setting('prueba.puertas', true) as p",
      )
    ).rows[0]?.p;
    await db.exec("reset role");
    return {
      resolucion,
      puertas: (anotadas ?? "").split(";").filter((x) => x !== ""),
      antes,
      despues: await entrevistas(),
    };
  } finally {
    await db.exec("rollback");
  }
}

describe("RNF-SEG-01: resolver_revision es una puerta del negocio reportado", () => {
  it("RNF-SEG-01: retirar el aviso reportado cancela solo las entrevistas del negocio reportado, con la puerta de ese negocio, aunque otras postulantes tengan entrevistas con otro negocio", async () => {
    const { resolucion, puertas, antes, despues } = await retirarElAvisoDeB();
    assert.strictEqual(resolucion, "retirada_por_el_equipo");
    const vigentes = antes.filter(
      (e) => e.negocio === r.b.negocio && ["propuesta", "aceptada"].includes(e.situacion),
    );
    assert.isAtLeast(
      vigentes.length,
      2,
      "control de la prueba: B no tiene entrevistas que cancelar",
    );
    assert.isNotEmpty(
      antes.filter(
        (e) => e.negocio === r.a.negocio && ["propuesta", "aceptada"].includes(e.situacion),
      ),
      "control de la prueba: A no tiene entrevistas vigentes",
    );
    // Las de A, igual que antes; las vigentes de B, canceladas.
    assert.deepEqual(
      despues.filter((e) => e.negocio === r.a.negocio),
      antes.filter((e) => e.negocio === r.a.negocio),
    );
    const ids = new Set(vigentes.map((e) => e.id));
    assert.deepEqual(
      despues.filter((e) => ids.has(e.id)).map((e) => e.situacion),
      vigentes.map(() => "cancelada"),
    );
    // Cada entrevista que cambió, con la puerta del negocio reportado abierta.
    assert.deepEqual(
      puertas,
      vigentes.map(() => `del_negocio|${r.b.negocio}`),
    );
  });

  it("control de la prueba: si resolver_revision abriera sin negocio, el disparador lo anotaría", async () => {
    const { puertas } = await retirarElAvisoDeB(true);
    assert.isNotEmpty(puertas);
    assert.deepEqual(
      puertas,
      puertas.map(() => "sin_negocio|"),
    );
  });
});

describe("BD-14: lo que no es una apertura no abre", () => {
  it("BD-14: el texto de una puerta de otra transacción no abre nada", async () => {
    const copiada = await comoNegocio(db, r.a, async () => {
      const v = await db.query<{ v: string }>("select empleo.prueba_sin_cerrar(false) as v");
      return v.rows[0]?.v as string;
    });
    assert.isNotEmpty(copiada);
    const vistas = await comoNegocio(db, r.a, async () => {
      await db.query("select pg_catalog.set_config('coddvisor.puerta', $1, true)", [copiada]);
      return ids("select x as id from empleo.prueba_leer() x");
    });
    assert.deepEqual(vistas, []);
  });

  it("BD-14: el contexto firmado puesto como puerta no abre nada", async () => {
    const vistas = await comoNegocio(db, r.a, async () => {
      await db.query(
        "select pg_catalog.set_config('coddvisor.puerta', pg_catalog.current_setting('coddvisor.contexto'), true)",
      );
      return ids("select x as id from empleo.prueba_leer() x");
    });
    assert.deepEqual(vistas, []);
  });

  it("BD-14: una puerta con el formato de antes, bien firmada, no abre nada", async () => {
    const vistas = await enTransaccion(db, async () => {
      // Como la escribía nucleo.abrir_puerta hasta R10: nombre|puerta|marca|firma.
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, r.a.cuenta, r.a.negocio]);
      await db.exec("reset role");
      await db.query(
        `select pg_catalog.set_config('coddvisor.puerta',
           x.texto || '|' || nucleo.firma_del_contexto(x.texto), true)
           from (select 'empleo.prueba_leer|puerta|' || nucleo.marca_de_transaccion() as texto) x`,
      );
      await comoRol(db, "coddvisor_app");
      return ids("select x as id from empleo.prueba_leer() x");
    });
    assert.deepEqual(vistas, []);
  });

  for (const sinNegocio of [false, true]) {
    it(`RNF-SEG-01: una puerta ${sinNegocio ? "sin negocio" : "del negocio"} que no se cierra no le deja ver nada a la aplicación en una lectura directa`, async () => {
      // Rosa, integrante de A, con A abierto: sin puerta ve lo suyo.
      const { antes, despues } = await comoNegocio(
        db,
        { ...r.a, cuenta: rosa.p.cuenta },
        async () => {
          const antes = await ids("select id from empleo.postulacion");
          await db.query("select empleo.prueba_sin_cerrar($1)", [sinNegocio]);
          return { antes, despues: await ids("select id from empleo.postulacion") };
        },
      );
      assert.deepEqual(antes, [rosa.id]);
      assert.deepEqual(despues, []);
    });
  }
});

describe("BD-14: quién ejecuta las funciones de la puerta", () => {
  it("BD-14: solo el rol de empleo abre sin negocio y pregunta por la puerta; la aplicación solo pregunta si hay una", async () => {
    const r2 = await db.query<{ rol: string; funcion: string }>(
      `select x.rol, x.funcion from (values ('coddvisor_app'), ('coddvisor_libros'),
              ('coddvisor_puertas_identidad'), ('coddvisor_puertas_empleo')) as r(rol)
         cross join lateral (values (r.rol, 'nucleo.abrir_puerta_sin_negocio(text)'),
                                    (r.rol, 'nucleo.puerta_sin_negocio()'),
                                    (r.rol, 'nucleo.negocio_de_la_puerta()'),
                                    (r.rol, 'nucleo.hay_puerta()'),
                                    (r.rol, 'nucleo.abrir_puerta(text)')) as x(rol, funcion)
        where pg_catalog.has_function_privilege(x.rol, x.funcion, 'execute')
        order by 1, 2`,
    );
    assert.deepEqual(r2.rows, [
      { rol: "coddvisor_app", funcion: "nucleo.hay_puerta()" },
      { rol: "coddvisor_puertas_empleo", funcion: "nucleo.abrir_puerta(text)" },
      { rol: "coddvisor_puertas_empleo", funcion: "nucleo.abrir_puerta_sin_negocio(text)" },
      { rol: "coddvisor_puertas_empleo", funcion: "nucleo.hay_puerta()" },
      { rol: "coddvisor_puertas_empleo", funcion: "nucleo.negocio_de_la_puerta()" },
      { rol: "coddvisor_puertas_empleo", funcion: "nucleo.puerta_sin_negocio()" },
    ]);
  });
});

/** Las cuatro tablas que cuelgan de una postulación y usan las puertas del negocio. */
const HIJAS = ["mensaje", "entrevista", "postulacion_evento", "celular_visto"] as const;

/**
 * Lo que se cambia al copiar una fila de A para que la copia sea válida: otra
 * cuenta en la postulación (una por aviso y cuenta) y una entrevista que ya
 * no está vigente (una vigente por postulación).
 */
const PARA_COPIAR: Readonly<Record<string, Record<string, string>>> = {
  entrevista: {
    situacion: "'cancelada'",
    lado_que_cancelo: "'negocio'",
    cancelada_en: "pg_catalog.now()",
  },
};

/**
 * El insert de una fila nueva copiada de la fila $1 de la tabla, con otro id y
 * las columnas cambiadas por las expresiones dadas. Devuelve su negocio y su
 * cuenta. Corre sin la seguridad por fila: prueba lo que hace la base, no la puerta.
 */
async function copia(tabla: string, cambios: Record<string, string>): Promise<string> {
  const columnas = (
    await db.query<{ c: string }>(
      `select a.attname as c from pg_catalog.pg_attribute a
        where a.attrelid = $1::regclass and a.attnum > 0 and not a.attisdropped order by a.attnum`,
      [`empleo.${tabla}`],
    )
  ).rows.map((x) => x.c);
  const todos = { ...PARA_COPIAR[tabla], ...cambios };
  const valores = columnas.map((c) => (c === "id" ? "gen_random_uuid()" : (todos[c] ?? c)));
  return `insert into empleo.${tabla} (${columnas.join(", ")})
          select ${valores.join(", ")} from empleo.${tabla} where id = $1
          returning negocio_id, cuenta_id`;
}

/** Una fila de A de la tabla. */
async function unaDeA(tabla: string): Promise<string> {
  const deA = await delNegocio(tabla, r.a.negocio);
  assert.isNotEmpty(deA, `A no tiene filas en ${tabla}: la prueba no prueba nada`);
  return deA[0] as string;
}

const uuid = (id: string) => `'${id}'::uuid`;

describe("RNF-SEG-01: cada fila dice su negocio, y es el dueño del aviso", () => {
  it("RNF-SEG-01: cada postulación y cada fila que cuelga de ella guardan el negocio del dueño del aviso", async () => {
    for (const tabla of ["postulacion", ...HIJAS]) {
      const desde =
        tabla === "postulacion"
          ? "empleo.postulacion h join empleo.postulacion p on p.id = h.id"
          : `empleo.${tabla} h join empleo.postulacion p on p.id = h.postulacion_id`;
      const r2 = await db.query<{ mal: number; todas: number }>(
        `select count(*) filter (where h.negocio_id is distinct from d.negocio_id)::int as mal, count(*)::int as todas
           from ${desde} join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id`,
      );
      assert.isAbove(r2.rows[0]?.todas ?? 0, 0, `no hay filas en ${tabla}`);
      assert.strictEqual(r2.rows[0]?.mal, 0, `${tabla} tiene filas con otro negocio`);
    }
  });

  for (const tabla of ["postulacion", ...HIJAS]) {
    it(`RNF-SEG-01: en empleo.${tabla}, la base pone el negocio de ${tabla === "postulacion" ? "su aviso" : "su postulación"} aunque se mande otro`, async () => {
      const de = await unaDeA(tabla);
      const cambios: Record<string, string> = { negocio_id: uuid(r.b.negocio) };
      if (tabla === "postulacion") cambios.cuenta_id = uuid(r.sinPostular.cuenta);
      const fila = await enTransaccion(db, async () => {
        const x = await db.query<{ negocio_id: string }>(await copia(tabla, cambios), [de]);
        return x.rows[0];
      });
      assert.strictEqual(fila?.negocio_id, r.a.negocio);
    });
  }

  it("RNF-SEG-01: sin el disparador, la base rechaza una postulación con un negocio que no es el dueño del aviso", async () => {
    const de = await unaDeA("postulacion");
    const sql = await copia("postulacion", {
      negocio_id: uuid(r.b.negocio),
      cuenta_id: uuid(r.sinPostular.cuenta),
    });
    await enTransaccion(db, async () => {
      await db.exec("alter table empleo.postulacion disable trigger negocio");
      assert.strictEqual(await codigoDeError(db, sql, [de]), "23503");
    });
  });

  for (const tabla of HIJAS) {
    it(`RNF-SEG-01: sin el disparador, la base rechaza en empleo.${tabla} un negocio distinto del de su postulación`, async () => {
      const de = await unaDeA(tabla);
      const sql = await copia(tabla, { negocio_id: uuid(r.b.negocio) });
      await enTransaccion(db, async () => {
        await db.exec(`alter table empleo.${tabla} disable trigger negocio`);
        assert.strictEqual(await codigoDeError(db, sql, [de]), "23503");
      });
    });
  }

  for (const tabla of DEL_NEGOCIO) {
    it(`RNF-SEG-01: el negocio de una fila de empleo.${tabla} no cambia (CV001)`, async () => {
      const de = await unaDeA(tabla);
      await enTransaccion(db, async () => {
        assert.strictEqual(
          await codigoDeError(db, `update empleo.${tabla} set negocio_id = $2 where id = $1`, [
            de,
            r.b.negocio,
          ]),
          "CV001",
        );
      });
    });
  }
});

/** Una fila de A de la tabla cuya postulación todavía tiene su cuenta, con esa cuenta. */
async function unaDeAConCuenta(tabla: string): Promise<{ id: string; cuenta: string }> {
  const f = await db.query<{ id: string; cuenta: string }>(
    `select h.id, p.cuenta_id as cuenta from empleo.${tabla} h
       join empleo.postulacion p on p.id = h.postulacion_id
      where p.negocio_id = $1 and p.cuenta_id is not null
      order by h.id limit 1`,
    [r.a.negocio],
  );
  assert.isNotEmpty(f.rows, `A no tiene filas con cuenta en ${tabla}: la prueba no prueba nada`);
  return f.rows[0] as { id: string; cuenta: string };
}

describe("RNF-SEG-01: la cuenta de cada fila es la de su postulación", () => {
  for (const tabla of HIJAS) {
    it(`RNF-SEG-01: en empleo.${tabla}, la base pone la cuenta de su postulación aunque se mande otra`, async () => {
      const de = await unaDeAConCuenta(tabla);
      const fila = await enTransaccion(db, async () => {
        const sql = await copia(tabla, { cuenta_id: uuid(r.sinPostular.cuenta) });
        return (await db.query<{ cuenta_id: string | null }>(sql, [de.id])).rows[0];
      });
      assert.strictEqual(fila?.cuenta_id, de.cuenta);
    });
  }

  it("RNF-SEG-01: la cuenta de una fila hija no cambia (CV001), y vaciarla se puede", async () => {
    const de = await unaDeAConCuenta("postulacion_evento");
    await enTransaccion(db, async () => {
      assert.strictEqual(
        await codigoDeError(
          db,
          "update empleo.postulacion_evento set cuenta_id = $2 where id = $1",
          [de.id, r.sinPostular.cuenta],
        ),
        "CV001",
      );
      const vacia = await db.query<{ cuenta_id: string | null }>(
        "update empleo.postulacion_evento set cuenta_id = null where id = $1 returning cuenta_id",
        [de.id],
      );
      assert.isNull(vacia.rows[0]?.cuenta_id);
    });
  });

  it("RF-TAL-16: olvidar a una persona deja vacía la cuenta de su postulación y de todo lo que cuelga de ella, como hoy", async () => {
    const quedan = await comoPersona(db, r.conEntrevista.p.cuenta, async () => {
      await db.query("select empleo.olvidar_persona(gen_random_uuid())");
      await db.exec("reset role");
      const filas = await db.query<{ tabla: string; con_cuenta: number; todas: number }>(
        `select x.tabla, count(*) filter (where x.cuenta_id is not null)::int as con_cuenta, count(*)::int as todas
           from (select 'postulacion' as tabla, cuenta_id from empleo.postulacion where id = $1
                 union all select 'mensaje', cuenta_id from empleo.mensaje where postulacion_id = $1
                 union all select 'entrevista', cuenta_id from empleo.entrevista where postulacion_id = $1
                 union all select 'postulacion_evento', cuenta_id from empleo.postulacion_evento where postulacion_id = $1
                 union all select 'celular_visto', cuenta_id from empleo.celular_visto where postulacion_id = $1) x
          group by x.tabla order by x.tabla`,
        [r.conEntrevista.id],
      );
      return filas.rows;
    });
    assert.deepEqual(
      quedan.map((f) => f.tabla),
      ["celular_visto", "entrevista", "mensaje", "postulacion", "postulacion_evento"],
    );
    for (const f of quedan) assert.strictEqual(f.con_cuenta, 0, `${f.tabla} guarda la cuenta`);
  });
});
