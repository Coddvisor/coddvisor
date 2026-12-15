// R13, solicitud 1 (RF-TAL-25): lo que dejó la revisión adversaria de los
// roles del equipo, ahora como pruebas permanentes. El catálogo de roles y
// partes es del plano de control: la aplicación no lo lee, nada se borra, los
// periodos no se cruzan, una persona tiene un solo rol vigente y la vigencia
// se lee con instantes, no con la zona de la sesión. Corre con PGlite.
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

const TABLAS = ["control.rol_del_equipo", "control.parte_del_rol_del_equipo"];

/** equipo_puede(parte) con la persona del equipo abierta por el portero. La aplicación no la ejecuta directo: la usan las puertas de empleo, así que aquí se llama como quien migra. */
const puede = (db: PGlite, t: Awaited<ReturnType<typeof equipo>>, parte: string, zona?: string) =>
  enEquipo(db, t, async () => {
    await comoSuperusuario(db);
    if (zona) await db.exec(`set local time zone '${zona}'`);
    const r = await db.query<{ ok: boolean }>("select identidad.equipo_puede($1) as ok", [parte]);
    return r.rows[0]?.ok;
  });

describe("RF-TAL-25: el catálogo de roles del equipo se cuida solo", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-25: la aplicación y los libros no leen el catálogo: es del plano de control", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_libros"]) {
      for (const tabla of TABLAS) {
        const r = await db.query<{ p: boolean }>(
          "select has_table_privilege($1, $2, 'select') as p",
          [rol, tabla],
        );
        assert.isFalse(r.rows[0]?.p, `${rol} lee ${tabla}`);
      }
    }
  });

  it("RF-TAL-25: nada se borra: ni una parte ni un rol", async () => {
    await enTransaccion(db, async () => {
      assert.isNotNull(
        await codigoDeError(
          db,
          "delete from control.parte_del_rol_del_equipo where rol_codigo = 'revisor'",
        ),
      );
      assert.isNotNull(
        await codigoDeError(db, "delete from control.rol_del_equipo where codigo = 'revisor'"),
      );
    });
  });

  it("RF-TAL-25: dos periodos de la misma parte del mismo rol no se cruzan (23P01)", async () => {
    await enTransaccion(db, async () => {
      const codigo = await codigoDeError(
        db,
        "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde, vigente_hasta) values ('solo_cifras', 'cifras', timestamptz '2026-12-05 00:00:00+00', timestamptz '2027-01-01 00:00:00+00')",
      );
      assert.equal(codigo, "23P01");
    });
  });

  it("RF-TAL-25: una parte no rige antes de que exista su rol ni más allá de su fin (23514)", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, vigente_hasta, sistema) values ('de_prueba', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', timestamptz '2026-12-20 00:00:00+00', 'talento')",
      );
      const antes = await codigoDeError(
        db,
        "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('de_prueba', 'cola', timestamptz '2020-01-01 00:00:00+00')",
      );
      assert.equal(antes, "23514", "una parte antes que su rol");
      const despues = await codigoDeError(
        db,
        "insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values ('de_prueba', 'cola', timestamptz '2026-12-02 00:00:00+00')",
      );
      assert.equal(despues, "23514", "una parte abierta de un rol que termina");
    });
  });

  it("RF-TAL-25: un rol no termina la transacción sin ninguna parte (23514)", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema) values ('sin_partes', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'talento')",
      );
      assert.equal(await codigoDeError(db, "set constraints all immediate"), "23514");
    });
  });

  it("RF-TAL-25: una persona tiene un solo rol vigente a la vez (23P01)", async () => {
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      await db.query(
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'talento', 'piso')",
        [cuenta],
      );
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'administrador', now() - interval '1 hour', 'talento', 'piso')",
        [cuenta],
      );
      assert.equal(codigo, "23P01");
    });
  });

  it("RF-TAL-25: nadie entra al equipo con un rol que ya no está activo en el catálogo (23514)", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "update control.rol_del_equipo set estado = 'inactivo' where codigo = 'solo_cifras'",
      );
      const cuenta = await cuentaDePrueba(db);
      const codigo = await codigoDeError(
        db,
        "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'solo_cifras', now() - interval '1 hour', 'talento', 'piso')",
        [cuenta],
      );
      assert.equal(codigo, "23514");
    });
  });

  it("RF-TAL-25: cada rol ve su parte y solo su parte", async () => {
    const cifras = await equipo(db, "solo_cifras");
    const revisa = await equipo(db, "revisor");
    const administra = await equipo(db, "administrador");
    assert.isTrue(await puede(db, cifras, "cifras"));
    assert.isFalse(await puede(db, cifras, "cola"));
    assert.isTrue(await puede(db, revisa, "cola"));
    assert.isFalse(await puede(db, revisa, "quienes"));
    assert.isTrue(await puede(db, administra, "quienes"));
    assert.isFalse(await puede(db, administra, "una_parte_que_no_existe"));
  });

  it("RF-TAL-25: la vigencia de un rol no cambia con la zona horaria de la sesión", async () => {
    const revisa = await equipo(db, "revisor");
    try {
      await db.exec(
        "update control.parte_del_rol_del_equipo set vigente_hasta = now() - interval '1 minute' where rol_codigo = 'revisor' and parte = 'cola'",
      );
      for (const zona of ["Pacific/Kiritimati", "Etc/GMT+12", "America/Lima", "UTC"]) {
        assert.isFalse(
          await puede(db, revisa, "cola", zona),
          `una parte vencida pasó con la zona ${zona}`,
        );
      }
      await db.exec(
        "update control.parte_del_rol_del_equipo set vigente_hasta = now() + interval '1 hour' where rol_codigo = 'revisor' and parte = 'cola'",
      );
      for (const zona of ["Pacific/Kiritimati", "Etc/GMT+12", "America/Lima", "UTC"]) {
        assert.isTrue(
          await puede(db, revisa, "cola", zona),
          `una parte vigente no pasó con la zona ${zona}`,
        );
      }
    } finally {
      await db.exec(
        "update control.parte_del_rol_del_equipo set vigente_hasta = null where rol_codigo = 'revisor' and parte = 'cola'",
      );
    }
  });
});
