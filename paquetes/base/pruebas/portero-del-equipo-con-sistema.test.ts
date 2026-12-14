// Acceso entre sistemas, T7 (RF-NEG-12, RF-TAL-06): el portero del equipo con
// sistema. portero.abrir_equipo_de(llave, cuenta, sesion, sistema) abre a la
// persona del equipo en un sistema y firma ese sistema junto con la persona;
// la de tres parámetros sigue y vale para Talento. Solo abre en el sistema de
// su llave: la llave filtrada de un servidor no sirve para otro sistema. Corre
// con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import { LLAVE_DEL_SISTEMA, llaveDe, sembrarElSistema } from "./sistema.ts";
import { equipo, LLAVE, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: el portero del equipo abre a la persona en un sistema y lo firma", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarElSistema(db);
    // Un rol de ensayo del sistema «sistema», solo con la parte «cifras».
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_sistema', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  });
  afterAll(async () => {
    await db.close();
  });

  /** Corre fn como la aplicación dentro de una transacción que se deshace. */
  async function comoAplicacion<T>(fn: () => Promise<T>): Promise<T> {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      return await fn();
    } finally {
      await db.exec("rollback");
    }
  }

  /** Abre con la llave del servidor de ese sistema, salvo que la prueba diga otra. */
  const abrir = async (cuenta: string, sesion: string, sistema: string, llave = llaveDe(sistema)) =>
    (
      await db.query<{ ok: boolean }>("select portero.abrir_equipo_de($1, $2, $3, $4) as ok", [
        llave,
        cuenta,
        sesion,
        sistema,
      ])
    ).rows[0]?.ok;
  const sistemaActual = async () =>
    (await db.query<{ s: string | null }>("select nucleo.equipo_sistema_actual() as s")).rows[0]?.s;
  const personaActual = async () =>
    (await db.query<{ c: string | null }>("select nucleo.equipo_actual() as c")).rows[0]?.c;

  /** Un acceso más, del sistema dado, para una persona del equipo que ya existe. */
  const darAcceso = (cuenta: string, rol: string, sistema: string) =>
    db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, $2, now() - interval '1 hour', $3, 'piso')",
      [cuenta, rol, sistema],
    );

  it("RF-NEG-12: abre a quien tiene su acceso en ese sistema, y el sistema queda firmado con la persona", async () => {
    const e = await equipo(db, "de_ensayo_sistema", true, "sistema");
    await comoAplicacion(async () => {
      assert.isTrue(await abrir(e.cuenta, e.sesion, "sistema"));
      assert.equal(await personaActual(), e.cuenta);
      assert.equal(await sistemaActual(), "sistema");
    });
  });

  it("RF-NEG-12: con la llave de Talento, el equipo no se abre en «sistema», y no deja nada abierto", async () => {
    const e = await equipo(db, "de_ensayo_sistema", true, "sistema");
    await comoAplicacion(async () => {
      assert.isFalse(await abrir(e.cuenta, e.sesion, "sistema", LLAVE));
      assert.isNull(await personaActual());
      assert.isNull(await sistemaActual());
    });
  });

  it("RF-NEG-12: con la llave del sistema, el equipo no se abre en Talento, tampoco con el portero de tres parámetros", async () => {
    const e = await equipo(db, "revisor", true, "talento");
    await comoAplicacion(async () => {
      assert.isFalse(await abrir(e.cuenta, e.sesion, "talento", LLAVE_DEL_SISTEMA));
      assert.isNull(await personaActual());
      assert.isNull(await sistemaActual());
      const tres = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo($1, $2, $3) as ok",
        [LLAVE_DEL_SISTEMA, e.cuenta, e.sesion],
      );
      assert.isFalse(tres.rows[0]?.ok);
      assert.isNull(await personaActual());
    });
  });

  it("RF-NEG-12: no abre a quien tiene acceso solo en otro sistema, y no deja nada abierto", async () => {
    const e = await equipo(db, "revisor", true, "talento");
    await comoAplicacion(async () => {
      assert.isFalse(await abrir(e.cuenta, e.sesion, "sistema"));
      assert.isNull(await personaActual());
      assert.isNull(await sistemaActual());
    });
  });

  it("RF-NEG-12: un sistema que no está en el catálogo no abre a nadie", async () => {
    const e = await equipo(db, "revisor", true, "talento");
    await comoAplicacion(async () => {
      assert.isFalse(await abrir(e.cuenta, e.sesion, "inventado"));
      assert.isNull(await personaActual());
    });
  });

  it("RF-NEG-12: sin el segundo paso en la sesión no abre, igual que el portero de siempre", async () => {
    const e = await equipo(db, "de_ensayo_sistema", false, "sistema");
    await comoAplicacion(async () => {
      assert.isFalse(await abrir(e.cuenta, e.sesion, "sistema"));
      assert.isNull(await sistemaActual());
    });
  });

  it("RF-NEG-12: el sistema firmado no se copia de otra transacción ni se escribe a mano", async () => {
    const e = await equipo(db, "de_ensayo_sistema", true, "sistema");
    await comoAplicacion(async () => {
      assert.isTrue(await abrir(e.cuenta, e.sesion, "sistema"));
      const firmado = (
        await db.query<{ v: string }>(
          "select current_setting('coddvisor.equipo_sistema', true) as v",
        )
      ).rows[0]?.v as string;
      // Cambiar el sistema sin la firma deja sin sistema.
      await db.query("select set_config('coddvisor.equipo_sistema', $1, true)", [
        firmado.replace("|equipo_sistema|sistema|", "|equipo_sistema|talento|"),
      ]);
      assert.isNull(await sistemaActual());
    });
    // En otra transacción, sin abrir, no hay sistema ni persona.
    await comoAplicacion(async () => {
      assert.isNull(await sistemaActual());
      assert.isNull(await personaActual());
    });
  });

  it("RF-NEG-12: abrir a otra persona o a otro sistema en la misma transacción quita el contexto anterior", async () => {
    const a = await equipo(db, "de_ensayo_sistema", true, "sistema");
    const b = await equipo(db, "revisor", true, "talento");
    await comoAplicacion(async () => {
      assert.isTrue(await abrir(a.cuenta, a.sesion, "sistema"));
      assert.isFalse(await abrir(b.cuenta, b.sesion, "sistema"));
      assert.isNull(await personaActual());
      assert.isNull(await sistemaActual());
    });
  });

  it("RF-TAL-06: el portero de tres parámetros sigue y es el de Talento", async () => {
    const talento = await equipo(db, "revisor", true, "talento");
    const otro = await equipo(db, "de_ensayo_sistema", true, "sistema");
    await comoAplicacion(async () => {
      assert.isTrue(
        (
          await db.query<{ ok: boolean }>("select portero.abrir_equipo($1, $2, $3) as ok", [
            LLAVE,
            talento.cuenta,
            talento.sesion,
          ])
        ).rows[0]?.ok,
      );
      assert.equal(await sistemaActual(), "talento");
    });
    await comoAplicacion(async () => {
      assert.isFalse(
        (
          await db.query<{ ok: boolean }>("select portero.abrir_equipo($1, $2, $3) as ok", [
            LLAVE,
            otro.cuenta,
            otro.sesion,
          ])
        ).rows[0]?.ok,
        "quien solo tiene acceso en otro sistema no abre el panel de Talento",
      );
    });
  });

  it("RF-TAL-06: un acceso a otro sistema no abre la cola, ni siquiera con un rol que lleva la parte «cola»", async () => {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_sistema_cola', 'identidad.roles_del_equipo.revisor', 10, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_sistema_cola', 'cola', timestamptz '2026-12-01 00:00:00+00');`);
    const e = await equipo(db, "de_ensayo_sistema_cola", true, "sistema");
    const cola = () => codigoDeError(db, "select * from empleo.cola_del_equipo(10)");
    // Talento abre con el portero de tres parámetros, que solo abre a quien tiene su acceso en Talento.
    await comoAplicacion(async () => {
      await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, e.cuenta, e.sesion]);
      assert.equal(await cola(), "CV052");
    });
  });

  it("RF-TAL-06: lo que la persona puede ver depende del sistema en que abrió", async () => {
    // Una persona con revisor en Talento y un rol que solo ve cifras en «sistema».
    const e = await equipo(db, "revisor", true, "talento");
    await darAcceso(e.cuenta, "de_ensayo_sistema", "sistema");
    const cola = () => codigoDeError(db, "select * from empleo.cola_del_equipo(10)");
    await comoAplicacion(async () => {
      assert.isTrue(await abrir(e.cuenta, e.sesion, "talento"));
      assert.isNull(await cola(), "en Talento el revisor ve la cola");
    });
    await comoAplicacion(async () => {
      assert.isTrue(await abrir(e.cuenta, e.sesion, "sistema"));
      assert.equal(
        await cola(),
        "CV052",
        "en el otro sistema, su rol de allí no ve la cola de Talento",
      );
    });
  });

  // La regresión que halló la revisión adversaria de T7: las puertas del segundo paso corren con
  // la persona abierta por abrir_persona, antes de que exista un sistema firmado, y tienen que
  // seguir sirviendo a quien tiene su acceso vigente.
  for (const [puerta, sql] of [
    ["segundo_paso_de_la_cuenta", "select * from identidad.segundo_paso_de_la_cuenta()"],
    ["anotar_segundo_paso", "select identidad.anotar_segundo_paso('secreto-cifrado')"],
    ["codigo_equivocado", "select identidad.codigo_equivocado()"],
    ["dar_segundo_paso", "select identidad.dar_segundo_paso(gen_random_uuid(), 1)"],
  ] as const) {
    it(`RF-TAL-06: identidad.${puerta} sigue sirviendo a la persona del equipo que aún no dio su segundo paso`, async () => {
      const e = await equipo(db, "revisor", false, "talento");
      await comoAplicacion(async () => {
        await db.query("select portero.abrir_persona($1, $2)", [LLAVE, e.cuenta]);
        assert.notEqual(await codigoDeError(db, sql), "CV052");
      });
    });
  }

  it("RF-NEG-12: es una puerta con su dueño (BD-14): la aplicación la ejecuta y el rol de libros no", async () => {
    const f = "'portero.abrir_equipo_de(text, uuid, uuid, text)'::regprocedure";
    const r = (
      await db.query<{ dueno: string; app: boolean; libros: boolean; publico: boolean }>(
        `select pg_get_userbyid(proowner) as dueno,
                has_function_privilege('coddvisor_app', oid, 'execute') as app,
                has_function_privilege('coddvisor_libros', oid, 'execute') as libros,
                has_function_privilege('public', oid, 'execute') as publico
           from pg_proc where oid = ${f}`,
      )
    ).rows[0];
    assert.equal(r?.dueno, "coddvisor_puertas_nucleo");
    assert.isTrue(r?.app);
    assert.isFalse(r?.libros);
    assert.isFalse(r?.publico);
  });
});
