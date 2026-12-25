// Segunda pasada de la revisión de base de R2 (ola 5): lo que las
// correcciones de la primera dejaron abierto. Cada prueba falla hoy.
// Al final, publicar desde lo que vio la persona (RF-TAL-04): un segundo
// «Publicar otra vez» sobre un aviso que ya volvió a la vista no lo renueva.
// Corre con PGlite (PostgreSQL 17) y cambia a coddvisor_app para todo lo que
// hace la aplicación.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  cuentaDePrueba,
  MIRAR_RAZONES_SOCIALES,
} from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
const opciones = (sueldo: string) =>
  JSON.stringify([{ sueldo, unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }]);

interface Negocio {
  negocio: string;
  cuenta: string;
  local: string;
}
interface Equipo {
  cuenta: string;
  sesion: string;
}

async function sembrar(db: PGlite): Promise<void> {
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  await db.exec(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba');
  `);
}

async function negocioNuevo(db: PGlite): Promise<Negocio> {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
  const negocio = (
    await db.query<{ n: string }>(
      "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
      [crypto.randomUUID()],
    )
  ).rows[0]?.n as string;
  await db.exec("commit");
  const local = (
    await db.query<{ id: string }>("select id from nucleo.establecimiento where tenant_id = $1", [
      negocio,
    ])
  ).rows[0]?.id as string;
  return { negocio, cuenta, local };
}

async function enNegocio<T>(db: PGlite, g: Negocio, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
      LLAVE,
      g.cuenta,
      g.negocio,
    ]);
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió el negocio");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

const guardar = (db: PGlite, g: Negocio, id: string, puesto: string, sueldo = "1300.00") =>
  db.query(
    "select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb, (select a.version from empleo.aviso a where a.id = $2))",
    [crypto.randomUUID(), id, g.local, puesto, opciones(sueldo)],
  );
const publicar = async (db: PGlite, id: string) =>
  (
    await db.query<{ s: string }>(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
      [crypto.randomUUID(), id],
    )
  ).rows[0]?.s;
const cerrar = (db: PGlite, id: string) =>
  db.query(
    "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
    [crypto.randomUUID(), id],
  );
const ruc = (db: PGlite, situacion: string) =>
  db.query(
    "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
    [situacion],
  );

async function equipo(db: PGlite): Promise<Equipo> {
  const cuenta = await cuentaDePrueba(db);
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
    [cuenta],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  return { cuenta, sesion };
}

async function aprobar(db: PGlite, t: Equipo, aviso: string): Promise<void> {
  const rev = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [aviso],
    )
  ).rows[0]?.id;
  assert.isDefined(rev, "el aviso no está en la cola");
  await db.exec(MIRAR_RAZONES_SOCIALES);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
  await db.query("select empleo.resolver_revision($1, true, null)", [rev]);
  await db.exec("commit");
}

const publico = async (db: PGlite, id: string) =>
  (
    await db.query<{ situacion: string; puesto: string; ruc: boolean }>(
      "select situacion, puesto, tiene_ruc_activo_y_habido as ruc from empleo.aviso_publicado where id = $1",
      [id],
    )
  ).rows[0];

describe("empleo: reanudar un aviso pausado y la cola del equipo", () => {
  let db: PGlite;
  let t: Equipo;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrar(db);
    t = await equipo(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-03: un aviso pausado por el RUC, cambiado con un sueldo bajo el mínimo, no vuelve a publicarse sin revisar sus opciones", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Ayudante de cocina");
      await publicar(db, x);
    });
    await aprobar(db, t, x);
    assert.strictEqual((await publico(db, x))?.situacion, "visible");

    // El RUC deja de estar habido: el aviso queda pausado, y pausado no se cambia (CV045).
    await enNegocio(db, b, () => ruc(db, "no_habido"));
    const codigo = await enNegocio(db, b, async () => {
      await codigoDeError(
        db,
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Otro puesto', 'Tareas', false, $4::jsonb, (select a.version from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x, b.local, opciones("1.00")],
      );
      await ruc(db, "activo_y_habido");
      return codigoDeError(
        db,
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      );
    });

    const interno = (
      await db.query<{ situacion: string; puesto: string; sueldo: string }>(
        `select a.situacion, a.puesto, o.sueldo::text as sueldo from empleo.aviso a
           join empleo.aviso_opcion o on o.tenant_id = a.tenant_id and o.aviso_id = a.id and o.estado = 'activo'
          where a.tenant_id = $1 and a.id = $2`,
        [b.negocio, x],
      )
    ).rows[0];
    assert.isFalse(
      codigo === null && interno?.situacion === "publicado" && interno.sueldo === "1.00",
      "el aviso quedó publicado con un sueldo de 1.00, bajo el mínimo, sin CV049",
    );
    assert.strictEqual(
      (await publico(db, x))?.puesto,
      interno?.puesto,
      "lo público y el aviso publicado dicen cosas distintas",
    );
  });

  it("RF-TAL-04: un aviso aprobado con el RUC no habido, que luego se habilita y se publica, muestra la insignia", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Ayudante de cocina");
      await publicar(db, x);
      await ruc(db, "no_habido");
    });
    await aprobar(db, t, x); // queda pausado, con tiene_ruc_activo_y_habido = false
    assert.strictEqual((await publico(db, x))?.situacion, "pausado");

    await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      return publicar(db, x);
    });
    const p = await publico(db, x);
    assert.strictEqual(p?.situacion, "visible");
    assert.isTrue(p?.ruc, "visible con el RUC activo y habido, pero sin la insignia");
  });

  it("RF-TAL-06: cerrar un aviso en revisión, cambiarlo y publicarlo otra vez no choca con su caso viejo de la cola", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    const codigo = await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Ayudante de cocina");
      assert.strictEqual(await publicar(db, x), "en_revision");
      await cerrar(db, x);
      await guardar(db, b, x, "Ayudante de cocina, corregido");
      return codigoDeError(
        db,
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      );
    });
    assert.notStrictEqual(
      codigo,
      "23505",
      "publicar falló con una violación de unicidad cruda (revision_del_equipo_una_pendiente)",
    );
  });

  it("RF-TAL-06: dos negocios con avisos del mismo id en la cola no se estorban (el índice único no empieza por el negocio)", async () => {
    const a = await negocioNuevo(db);
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Puesto de B");
    });
    await enNegocio(db, a, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, a, x, "Puesto de A");
      assert.strictEqual(await publicar(db, x), "en_revision");
    });
    const codigo = await enNegocio(db, b, () =>
      codigoDeError(
        db,
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      ),
    );
    assert.strictEqual(codigo, null, `B no pudo mandar su aviso a la cola por el de A: ${codigo}`);
  });

  it("RF-TAL-04: «Publicar otra vez» desde pausado, cuando otro ya lo volvió a mostrar, no lo renueva: no gasta otra publicación, no crea otra versión ni alarga su vencimiento", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Ayudante de cocina");
      await publicar(db, x);
      await ruc(db, "no_habido");
    });
    await aprobar(db, t, x); // queda pausado: el RUC ya no figura habido

    const huella = async () =>
      (
        await db.query<{ usadas: number; versiones: number; vence: string; situacion: string }>(
          `select (select count(*)::int from empleo.publicacion_usada u where u.tenant_id = a.tenant_id and u.aviso_id = a.id) as usadas,
                  (select count(*)::int from empleo.aviso_version v where v.tenant_id = a.tenant_id and v.aviso_id = a.id) as versiones,
                  a.vence_en::text as vence, a.situacion
             from empleo.aviso a where a.tenant_id = $1 and a.id = $2`,
          [b.negocio, x],
        )
      ).rows[0];
    const desdePausado = (op: string) =>
      db.query<{ s: string }>("select empleo.publicar_aviso($1, $2, 'pausado') as s", [op, x]);

    // La dueña lo vuelve a mostrar desde lo que vio: pausado.
    const primero = await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      return (await desdePausado(crypto.randomUUID())).rows[0]?.s;
    });
    assert.strictEqual(primero, "publicado");
    const antes = await huella();
    assert.strictEqual(antes?.situacion, "publicado");

    // Su encargada también lo vio pausado y toca después: ya cambió, así que nada.
    const segundo = await enNegocio(
      db,
      b,
      async () => (await desdePausado(crypto.randomUUID())).rows[0]?.s,
    );
    assert.strictEqual(segundo, "publicado", "debe responder cómo está el aviso ahora");
    assert.deepEqual(
      await huella(),
      antes,
      "el segundo toque renovó el aviso que ya estaba a la vista",
    );
  });

  it("RF-TAL-04: publicar desde una situación vacía es un error, nunca una publicación sin revisar lo que vio la persona", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    const codigo = await enNegocio(db, b, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, b, x, "Ayudante de cocina");
      return codigoDeError(db, "select empleo.publicar_aviso($1, $2, null)", [
        crypto.randomUUID(),
        x,
      ]);
    });
    assert.strictEqual(codigo, "22004");
  });
});
