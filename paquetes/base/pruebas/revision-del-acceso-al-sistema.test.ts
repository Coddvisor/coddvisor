// Lo que encontró la revisión de base de 20261222090000_acceso_al_sistema.sql
// («Entrar con Google», T2 y T3; RF-NEG-01, RNF-SEG-01), el 12-dic-2026. Cada
// prueba fallaba antes del arreglo. Dos hallazgos quedaron fuera, escritos en
// la solicitud: que la sesión del sistema nazca aunque su único negocio esté
// inactivo (la seguridad por fila esconde el negocio sin abrirlo; el portero no
// lo abre), y que el portero del equipo no mire el sistema de la llave. Corren
// con PGlite 0.4.x (PostgreSQL 17) y `set local role` a un rol de la
// aplicación.
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, CARPETA_DE_MIGRACIONES, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  comoRol,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import { LLAVE, negocioNuevo, resumen, sembrarTalento } from "./talento.ts";

const ESTA = "20261222090000_acceso_al_sistema.sql";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const SESION =
  "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '1 hour', $4)";

async function sesionDelSistema(cuenta: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(SESION, [id, cuenta, resumen(id), "sistema"]);
  return id;
}

/** Abre a la persona con esa llave y llama a identidad.abrir_negocio como la aplicación. Devuelve el negocio que quedó activo. */
async function abrirNegocioPorIdentidad(
  llave: string,
  cuenta: string,
  op: string,
  ruc: string,
  confirmar = false,
): Promise<{ devuelto: string | null; activo: string | null; error: string | null }> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [llave, cuenta]);
    let devuelto: string | null = null;
    const error: string | null = null;
    try {
      devuelto =
        (
          await db.query<{ n: string }>(
            "select identidad.abrir_negocio($1, 'N', $2, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
            [op, ruc],
          )
        ).rows[0]?.n ?? null;
    } catch (e) {
      const codigo = (e as { code?: string }).code ?? "?";
      await db.exec("rollback");
      return { devuelto: null, activo: null, error: codigo };
    }
    const activo =
      (await db.query<{ t: string | null }>("select nucleo.tenant_actual() as t")).rows[0]?.t ??
      null;
    await db.exec(confirmar ? "commit" : "rollback");
    return { devuelto, activo, error };
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("RF-NEG-01: con la llave del sistema, ninguna puerta deja abierto un negocio sin el sistema", () => {
  it("RF-NEG-01: repetir el op_id de un negocio de Talento no lo abre con la llave del sistema", async () => {
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const ruc = `ruc-${crypto.randomUUID()}`;
    // El negocio nace en Talento, sin el sistema.
    const nacido = await abrirNegocioPorIdentidad(LLAVE, cuenta, op, ruc, true);
    assert.isNotNull(nacido.devuelto);
    // portero.abrir_negocio lo niega con la llave del sistema (lo que ya prueba la solicitud)...
    const portero = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      return (
        await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
          LLAVE_DEL_SISTEMA,
          cuenta,
          nacido.devuelto,
        ])
      ).rows[0]?.ok;
    });
    assert.isFalse(portero);
    // ...pero la puerta de identidad lo deja abierto en la transacción.
    const r = await abrirNegocioPorIdentidad(LLAVE_DEL_SISTEMA, cuenta, op, ruc);
    assert.isTrue(
      r.error !== null || r.activo === null,
      `con la llave del sistema quedó abierto ${r.activo}, que no tiene el sistema`,
    );
  });

  it("RF-NEG-01: con la llave del sistema no nace ni queda abierto un negocio sin el sistema", async () => {
    const cuenta = await cuentaDePrueba(db);
    const r = await abrirNegocioPorIdentidad(
      LLAVE_DEL_SISTEMA,
      cuenta,
      crypto.randomUUID(),
      `ruc-${crypto.randomUUID()}`,
    );
    assert.isTrue(
      r.error !== null || r.activo === null,
      `con la llave del sistema quedó abierto ${r.activo}, que no tiene el sistema`,
    );
  });
});

describe("RF-NEG-01: Better Auth no alarga ni revive una sesión del sistema", () => {
  it("RF-NEG-01: Better Auth no alarga una sesión del sistema cuyo negocio ya no tiene el sistema", async () => {
    const g = await negocioNuevo(db);
    const acceso = await darElSistema(db, g.negocio);
    const id = await sesionDelSistema(g.cuenta);
    await db.query("update control.sistema_del_negocio set vigente_hasta = now() where id = $1", [
      acceso,
    ]);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = now() + interval '10 years' where id = $1",
          [id],
        ),
        "Better Auth alargó diez años una sesión del sistema sin acceso",
      );
    });
  });

  it("RF-NEG-01: Better Auth no revive una sesión del sistema que ya se cerró", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const id = await sesionDelSistema(g.cuenta);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      await db.query("update control.sesion set estado = 'eliminado' where id = $1", [id]);
      assert.isNotNull(
        await codigoDeError(db, "update control.sesion set estado = 'activo' where id = $1", [id]),
        "Better Auth volvió a activar una sesión cerrada",
      );
    });
  });
});

describe("RF-NEG-01: un sistema inactivo no abre ningún negocio", () => {
  it("RF-NEG-01: con el sistema inactivo en el catálogo, ningún negocio lo tiene (como dice su comentario)", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    await enTransaccion(db, async () => {
      await db.query(
        "update control.sistema_del_equipo set estado = 'inactivo' where codigo = 'sistema'",
      );
      const r = await db.query<{ si: boolean }>(
        "select nucleo.negocio_con_el_sistema($1, 'sistema') as si",
        [g.negocio],
      );
      assert.isFalse(r.rows[0]?.si, "un sistema inactivo sigue abriendo el negocio");
      const id = crypto.randomUUID();
      assert.equal(
        await codigoDeError(db, SESION, [id, g.cuenta, resumen(id), "sistema"]),
        "CV142",
        "un sistema inactivo sigue dando sesiones",
      );
    });
  });
});

describe("BD-15: la migración no traba control.sesion mientras la recorre", () => {
  it("BD-15: la clave «not valid» de control.sesion se valida en otra migración", async () => {
    const sql = (await readFile(`${CARPETA_DE_MIGRACIONES}${ESTA}`, "utf8")).toLowerCase();
    const agrega = /add constraint sesion_sistema_fkey[\s\S]*?not valid/.test(sql);
    const valida = /validate constraint sesion_sistema_fkey/.test(sql);
    assert.isFalse(
      agrega && valida,
      "«not valid» y «validate» en la misma transacción: la validación recorre control.sesion con el candado AccessExclusive del «add column»",
    );
  });

  it("BD-15: al validar, control.sesion no queda trabada para Better Auth (AccessExclusive y recorrido entero en la misma transacción)", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const base = await baseVacia();
    try {
      await crearMigrador(base);
      await aplicarMigraciones(
        (sql) => base.exec(sql),
        todas.filter((m) => m.nombre < ESTA),
        MIGRADOR,
      );
      const cuenta = await cuentaDePrueba(base);
      const id = crypto.randomUUID();
      await base.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
        [id, cuenta, resumen(id)],
      );
      const esta = todas.find((m) => m.nombre === ESTA);
      assert.isDefined(esta);
      // pg_stat_xact_user_tables trae también lo pendiente de transacciones
      // anteriores (PostgreSQL 15 y después): se mide la diferencia dentro de
      // la transacción de la migración. Medido sentencia por sentencia, el
      // único recorrido de control.sesion es el «validate constraint».
      const recorridos = async () =>
        (
          await base.query<{ n: number }>(
            "select coalesce((select seq_scan::int from pg_stat_xact_user_tables where relid = 'control.sesion'::regclass), 0) as n",
          )
        ).rows[0]?.n ?? 0;
      await base.exec(`begin; set local role ${MIGRADOR};`);
      const antes = await recorridos();
      await base.exec(`${esta?.sql}\n;`);
      const despues = await recorridos();
      const r = await base.query<{ tabla: string; modo: string }>(
        `select c.relname as tabla, l.mode as modo from pg_locks l join pg_class c on c.oid = l.relation
          where l.pid = pg_backend_pid() and l.granted and l.mode = 'AccessExclusiveLock'
            and c.relnamespace = 'control'::regnamespace
            and c.relname in ('sesion', 'llave_del_portero', 'sistema_del_equipo') order by 1`,
      );
      await base.exec("rollback");
      const trabadas = r.rows.map((f) => f.tabla);
      const recorrida = despues > antes;
      assert.isFalse(
        trabadas.includes("sesion") && recorrida,
        `trabadas en AccessExclusive hasta el commit: ${trabadas.join(", ")}; control.sesion recorrida entera: ${recorrida}`,
      );
    } finally {
      await base.close();
    }
  }, 180_000);
});

describe("RNF-SEG-01: una sesión no cambia de cuenta", () => {
  it("RNF-SEG-01: una sesión del sistema no pasa a una cuenta sin el acceso", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const id = await sesionDelSistema(g.cuenta);
    const ajena = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_puertas_identidad");
      assert.isNotNull(
        await codigoDeError(db, "update control.sesion set cuenta_id = $2 where id = $1", [
          id,
          ajena,
        ]),
        "la sesión del sistema pasó a una cuenta que no trabaja en ningún negocio con el sistema",
      );
    });
  });
});

describe("RF-NEG-13: la sesión de Talento no tiene último uso", () => {
  it("RF-NEG-13: una sesión de Talento nace sin último uso, la cree quien la cree", async () => {
    const cuenta = await cuentaDePrueba(db);
    const id = crypto.randomUUID();
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, ultimo_uso_en) values ($1, $2, $3, now() + interval '1 hour', now() + interval '1 year')",
        [id, cuenta, resumen(id)],
      );
      await db.exec("reset role");
      const r = await db.query<{ uso: string | null }>(
        "select ultimo_uso_en as uso from control.sesion where id = $1",
        [id],
      );
      assert.isNull(r.rows[0]?.uso, "comentario: «Vacío en Talento»; Better Auth lo puso");
    });
  });
});
