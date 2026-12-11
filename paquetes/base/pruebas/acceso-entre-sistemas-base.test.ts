// Acceso entre sistemas, T2 y T3 (RF-NEG-12, RF-TAL-06, RF-TAL-25): la base
// que sostiene el pedido de acceso del equipo de Coddvisor entre sistemas. Un
// catálogo de sistemas, el sistema y si se ofrece por pedido en cada rol, la
// parte «accesos» de quien administra, el origen de cada fila del equipo (piso
// o pedido) y un solo rol vigente por persona y por sistema. El piso (la
// fundadora y un administrador del repositorio) no lo cambia ninguna persona
// con una cuenta abierta. Corre con PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoSuperusuario,
  cuentaDePrueba,
  enTransaccion,
} from "./apoyo.ts";
import { enEquipo, equipo, sembrarTalento } from "./talento.ts";

describe("RF-NEG-12: el sistema de cada rol y de cada persona del equipo", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-NEG-12: hay un catálogo de sistemas con Talento y el sistema, y la aplicación no lo lee", async () => {
    const r = await db.query<{ codigo: string }>(
      "select codigo from control.sistema_del_equipo order by codigo",
    );
    assert.deepEqual(
      r.rows.map((f) => f.codigo),
      ["sistema", "talento"],
    );
    for (const rol of ["coddvisor_app", "coddvisor_libros"]) {
      const p = await db.query<{ p: boolean }>(
        "select has_table_privilege($1, 'control.sistema_del_equipo', 'select') as p",
        [rol],
      );
      assert.isFalse(p.rows[0]?.p, `${rol} lee el catálogo de sistemas`);
    }
  });

  it("RF-NEG-12: solo cifras y revisor se ofrecen por pedido; administrador no", async () => {
    const r = await db.query<{ codigo: string; sistema: string; ofrecible_por_pedido: boolean }>(
      "select codigo, sistema, ofrecible_por_pedido from control.rol_del_equipo order by codigo",
    );
    assert.deepEqual(r.rows, [
      { codigo: "administrador", sistema: "talento", ofrecible_por_pedido: false },
      { codigo: "revisor", sistema: "talento", ofrecible_por_pedido: true },
      { codigo: "solo_cifras", sistema: "talento", ofrecible_por_pedido: true },
    ]);
  });

  it("RF-NEG-12: la parte «accesos» la tiene solo quien administra", async () => {
    const r = await db.query<{ rol_codigo: string }>(
      "select rol_codigo from control.parte_del_rol_del_equipo where parte = 'accesos' and estado = 'activo' order by rol_codigo",
    );
    assert.deepEqual(
      r.rows.map((f) => f.rol_codigo),
      ["administrador"],
    );
  });

  it("RF-NEG-12: las filas del equipo de hoy valen: son del piso y de Talento", async () => {
    const t = await equipo(db, "revisor");
    const r = await db.query<{ sistema: string; origen: string; pedido_id: string | null }>(
      "select sistema, origen, pedido_id from control.equipo_coddvisor where cuenta_id = $1",
      [t.cuenta],
    );
    assert.deepEqual(r.rows, [{ sistema: "talento", origen: "piso", pedido_id: null }]);
  });

  it("RF-NEG-12: el origen de una fila del equipo es piso o pedido, y nada más (23514)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, origen) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'otro')",
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  /** Un rol de ensayo del otro sistema, con su parte, dentro de la transacción en curso. */
  async function rolDeEnsayo(): Promise<void> {
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  }

  it("RF-TAL-25: una persona puede tener un rol en cada sistema a la vez, pero no dos en el mismo (23P01)", async () => {
    await enTransaccion(db, async () => {
      await rolDeEnsayo();
      const cuenta = await cuentaDePrueba(db);
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'talento')",
        [cuenta],
      );
      // Un rol en el otro sistema, a la vez: vale.
      assert.isNull(
        await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema) values (gen_random_uuid(), $1, 'de_ensayo', now() - interval '1 hour', 'sistema')",
          [cuenta],
        ),
      );
      // Otro rol en el mismo sistema, a la vez: no.
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema) values (gen_random_uuid(), $1, 'administrador', now() - interval '1 hour', 'talento')",
          [cuenta],
        ),
        "23P01",
      );
    });
  });

  it("RF-NEG-12: un rol de un sistema no se da en otro sistema (23514)", async () => {
    await enTransaccion(db, async () => {
      await rolDeEnsayo();
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema) values (gen_random_uuid(), $1, 'de_ensayo', now() - interval '1 hour', 'talento')",
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });
});

describe("RF-TAL-06: el piso del equipo no lo cambia nadie con una cuenta abierta", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-06: con una cuenta abierta no se cambia ni se quita una fila del piso, y no se da de alta otra", async () => {
    const t = await equipo(db, "revisor");
    const otra = await cuentaDePrueba(db);
    const resultados = await enEquipo(db, t, async () => {
      await comoSuperusuario(db);
      return {
        cambia: await codigoDeError(
          db,
          "update control.equipo_coddvisor set vigente_hasta = now() + interval '1 day' where cuenta_id = $1",
          [t.cuenta],
        ),
        quita: await codigoDeError(
          db,
          "delete from control.equipo_coddvisor where cuenta_id = $1",
          [t.cuenta],
        ),
        alta: await codigoDeError(
          db,
          "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, origen) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'piso')",
          [otra],
        ),
      };
    });
    assert.isNotNull(resultados.cambia, "una cuenta abierta cambió una fila del piso");
    assert.isNotNull(resultados.quita, "una cuenta abierta quitó una fila del piso");
    assert.isNotNull(resultados.alta, "una cuenta abierta dio de alta una fila del piso");
  });

  it("RF-TAL-06: sin una cuenta abierta, quien migra sí cambia el piso", async () => {
    const t = await equipo(db, "revisor");
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() + interval '1 day' where cuenta_id = $1",
      [t.cuenta],
    );
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1 and vigente_hasta is not null",
      [t.cuenta],
    );
    assert.equal(r.rows[0]?.n, 1);
  });

  it("RF-TAL-06: el origen de una fila no cambia nunca, ni siquiera sin una cuenta abierta", async () => {
    const t = await equipo(db, "revisor");
    await enTransaccion(db, async () => {
      const codigo = await codigoDeError(
        db,
        "update control.equipo_coddvisor set origen = 'pedido' where cuenta_id = $1",
        [t.cuenta],
      );
      assert.isNotNull(codigo);
    });
  });
});
