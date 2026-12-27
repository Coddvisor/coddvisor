// R44, T1 (RF-TAL-52, RF-TAL-25, RF-TAL-06): lo que la base impide cuando la
// lista del equipo se mueva desde el panel, aunque el programa lo intente. Las
// puertas de invitar, cambiar un rol, quitar y devolver llegan después: aquí se
// escribe directo, con el rol que tendrán esas puertas y la persona abierta por
// el portero.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { type Equipo, enEquipo, enPersona, equipo, sembrarTalento } from "./talento.ts";

const PUERTAS = "coddvisor_puertas_identidad";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  // Hoy ningún rol se ofrece al invitar: lo siembra T3. Aquí se ofrece uno, para probar la regla.
  await db.exec(
    "update control.rol_del_equipo set es_ofrecible_al_invitar = true where codigo in ('revisor', 'administrador')",
  );
});
afterAll(async () => {
  await db.close();
});

/** El acceso abierto de una persona en Talento. */
async function acceso(cuenta: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "select id from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' and vigente_hasta is null",
    [cuenta],
  );
  assert.lengthOf(rows, 1);
  return rows[0]?.id as string;
}

/**
 * Una persona del equipo que entró por el panel hace un minuto: su lugar viene de
 * uno anterior, ya cerrado. Hace un minuto y no ahora, porque el reloj de PGlite va
 * de milisegundo en milisegundo: abrir y cerrar seguidos caería en el mismo instante,
 * y un lugar no termina cuando empieza.
 */
async function delPanel(rol = "revisor"): Promise<Equipo & { acceso: string }> {
  const t = await equipo(db, rol);
  const anterior = await acceso(t.cuenta);
  await db.query(
    "update control.equipo_coddvisor set vigente_hasta = now() - interval '1 minute' where id = $1",
    [anterior],
  );
  const id = crypto.randomUUID();
  await db.query(
    `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
       values ($1, $2, $3, now() - interval '1 minute', 'talento', 'panel', $4)`,
    [id, t.cuenta, rol, anterior],
  );
  return { ...t, acceso: id };
}

/** Escribe directo como las puertas, con la persona del equipo abierta. Devuelve el código del error, o null si pasó. */
const escribir = (quien: Equipo, sql: string, datos: unknown[] = []) =>
  enEquipo(db, quien, async () => {
    await db.exec(`set local role ${PUERTAS}`);
    return codigoDeError(db, sql, datos);
  });

/** Escribe sin ninguna cuenta abierta, como una migración o el flujo revisado, y confirma si pasó. */
async function directo(sql: string, datos: unknown[] = []): Promise<string | null> {
  await db.exec("begin");
  const codigo = await codigoDeError(db, sql, datos);
  await db.exec(codigo === null ? "commit" : "rollback");
  return codigo;
}

const CERRAR = "update control.equipo_coddvisor set vigente_hasta = now() where id = $1";
const ABRIR = `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
  values (gen_random_uuid(), $1, $2, now(), 'talento', 'panel', $3)`;

describe("R44: con una cuenta abierta nadie cambia su fila ni el piso, aunque escriba directo", () => {
  it("RF-TAL-52: quien administra cierra el lugar de otra persona que entró por el panel", async () => {
    const administra = await equipo(db, "administrador");
    const otra = await delPanel();
    assert.isNull(await escribir(administra, CERRAR, [otra.acceso]));
  });

  it("RF-TAL-52: nadie se quita ni se cambia el rol a sí mismo", async () => {
    const yo = await delPanel("administrador");
    assert.equal(await escribir(yo, CERRAR, [yo.acceso]), "42501");
    // Ni abriéndose otro lugar que siga al anterior.
    await db.query(CERRAR, [yo.acceso]);
    const codigo = await enPersona(db, yo.cuenta, async () => {
      await db.exec(`set local role ${PUERTAS}`);
      return codigoDeError(db, ABRIR, [yo.cuenta, "administrador", yo.acceso]);
    });
    assert.equal(codigo, "42501");
  });

  it("RF-TAL-06: el piso fijo no se cierra, no se cambia ni se da con una cuenta abierta", async () => {
    const administra = await equipo(db, "administrador");
    const delPiso = await equipo(db);
    assert.equal(await escribir(administra, CERRAR, [await acceso(delPiso.cuenta)]), "42501");
    assert.equal(
      await escribir(
        administra,
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
           values (gen_random_uuid(), $1, 'revisor', now(), 'talento', 'piso')`,
        [administra.cuenta],
      ),
      "42501",
    );
  });

  it("RF-TAL-52: con una cuenta abierta un lugar solo se cierra: no se reabre, no se alarga ni cambia de rol", async () => {
    const administra = await equipo(db, "administrador");
    const otra = await delPanel();
    assert.isNull(await escribir(administra, CERRAR, [otra.acceso]));
    for (const hasta of ["null", "now() + interval '1 year'"])
      assert.equal(
        await escribir(
          administra,
          `update control.equipo_coddvisor set vigente_hasta = ${hasta} where id = $1`,
          [otra.acceso],
        ),
        "42501",
        hasta,
      );
    // Uno abierto se cierra ahora: ni con una fecha pasada, ni para dentro de un siglo.
    const abierto = await delPanel();
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() + interval '1 hour' where id = $1",
      [abierto.acceso],
    );
    for (const hasta of ["vigente_desde + interval '1 microsecond'", "now() + interval '1 minute'"])
      assert.equal(
        await escribir(
          administra,
          `update control.equipo_coddvisor set vigente_hasta = ${hasta} where id = $1`,
          [abierto.acceso],
        ),
        "42501",
        hasta,
      );
    assert.isNull(await escribir(administra, CERRAR, [abierto.acceso]), "uno con fin se adelanta");
    // Y lo que ya terminó no se vuelve a fechar.
    await db.query(CERRAR, [otra.acceso]);
    assert.equal(await escribir(administra, CERRAR, [otra.acceso]), "42501");
    // El rol, la persona o el origen ni siquiera tienen permiso de columna.
    assert.equal(
      await escribir(
        administra,
        "update control.equipo_coddvisor set rol_del_equipo = 'administrador' where id = $1",
        [otra.acceso],
      ),
      "42501",
    );
  });
});

describe("R44: de dónde viene un lugar dado desde el panel", () => {
  it("RF-TAL-52: dice su invitación o el lugar anterior, uno de los dos, y los demás orígenes, ninguno", async () => {
    const t = await equipo(db);
    const anterior = await acceso(t.cuenta);
    await db.query(CERRAR, [anterior]);
    const alta = (origen: string, invitacion: string | null, viene: string | null) =>
      directo(
        `insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, invitacion_id, viene_de_id)
           values (gen_random_uuid(), $1, 'revisor', now(), 'talento', $2, $3, $4)`,
        [t.cuenta, origen, invitacion, viene],
      );
    assert.equal(await alta("panel", null, null), "23514", "sin ninguno");
    assert.equal(await alta("panel", crypto.randomUUID(), anterior), "23514", "con los dos");
    assert.equal(await alta("piso", null, anterior), "23514", "el piso no viene de otro");
    assert.isNull(await alta("panel", null, anterior));
  });

  it("RF-TAL-52: a un lugar lo sigue uno solo, aunque dos personas lo cambien a la vez", async () => {
    const otra = await delPanel();
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() - interval '30 seconds' where id = $1",
      [otra.acceso],
    );
    assert.isNull(
      await directo(ABRIR.replace("now()", "now() - interval '30 seconds'"), [
        otra.cuenta,
        "revisor",
        otra.acceso,
      ]),
    );
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() where viene_de_id = $1",
      [otra.acceso],
    );
    assert.equal(await directo(ABRIR, [otra.cuenta, "revisor", otra.acceso]), "23505");
  });
});

describe("R44: qué roles se dan desde el panel", () => {
  it("RF-TAL-52: un rol que no se ofrece al invitar no se da, y quien ya lo tenía lo conserva al devolverle el acceso", async () => {
    const t = await equipo(db);
    const anterior = await acceso(t.cuenta);
    await db.query(CERRAR, [anterior]);
    assert.equal(await directo(ABRIR, [t.cuenta, "solo_cifras", anterior]), "23514");

    const cifras = await equipo(db, "solo_cifras");
    const suyo = await acceso(cifras.cuenta);
    await db.query(CERRAR, [suyo]);
    assert.isNull(await directo(ABRIR, [cifras.cuenta, "solo_cifras", suyo]));
  });

  it("RF-TAL-25: la parte que suma gente no va en un rol que se da por un pedido, en ningún orden", async () => {
    const dar = (rol: string) =>
      codigoDeError(
        db,
        "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ($1, 'sumar_al_equipo', now())",
        [rol],
      );
    await db.exec("begin");
    try {
      assert.equal(await dar("revisor"), "23514");
      assert.equal(await dar("solo_cifras"), "23514");
      assert.isNull(await dar("administrador"));
      assert.equal(
        await codigoDeError(
          db,
          "update control.rol_del_equipo set es_ofrecible_por_pedido = true where codigo = 'administrador'",
        ),
        "23514",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("R44: los sellos de la lista del equipo", () => {
  it("RNF-INT-02: los pone la base, sin decir quién: eso va en el historial, que se vacía", async () => {
    const administra = await equipo(db, "administrador");
    const otra = await delPanel();
    assert.isNull(await escribir(administra, CERRAR, [otra.acceso]));
    const { rows } = await db.query(
      "select creado_por, actualizado_por, version, actualizado_en >= creado_en as despues from control.equipo_coddvisor where id = $1",
      [otra.acceso],
    );
    assert.deepStrictEqual(rows[0], {
      creado_por: null,
      actualizado_por: null,
      version: 2,
      despues: true,
    });
  });
});

describe("R44: lo mismo en la base del ERP", () => {
  it("RF-TAL-52: la lista del equipo tiene las mismas columnas y el mismo freno", async () => {
    const gestion = await baseMigrada("gestion");
    try {
      const { rows } = await gestion.query<{ c: string }>(
        `select column_name as c from information_schema.columns
          where table_schema = 'control' and table_name = 'equipo_coddvisor'
            and column_name in ('invitacion_id', 'viene_de_id', 'version') order by 1`,
      );
      assert.deepStrictEqual(
        rows.map((f) => f.c),
        ["invitacion_id", "version", "viene_de_id"],
      );
    } finally {
      await gestion.close();
    }
  });
});
