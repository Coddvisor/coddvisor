// Lo que encontró la revisión de base de R2 (ola 5), con una prueba cada
// hallazgo: un negocio no toca el aviso público de otro, lo que sale al
// público es lo que revisó el equipo, sin RUC habilitado nada queda visible,
// solo quien publica anota el RUC, y las puertas siguen sin ver otro negocio
// aunque quien migra salte la seguridad por fila (el postgres de Supabase).
// Corre con PGlite (PostgreSQL 17) y cambia a coddvisor_app para todo lo que
// hace la aplicación.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  comoRol,
  cuentaDePrueba,
  MIRAR_RAZONES_SOCIALES,
} from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
const OPCIONES = JSON.stringify([
  { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
]);

interface Negocio {
  negocio: string;
  cuenta: string;
  local: string;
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

/** Corre fn como la aplicación con el negocio abierto, y confirma. */
async function enNegocio<T>(
  db: PGlite,
  g: Negocio,
  fn: () => Promise<T>,
  cuenta = g.cuenta,
): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
      LLAVE,
      cuenta,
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

const guardar = (db: PGlite, g: Negocio, id: string, puesto = "Ayudante de cocina") =>
  db.query(
    "select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb, null)",
    [crypto.randomUUID(), id, g.local, puesto, OPCIONES],
  );
const publicar = async (db: PGlite, id: string) =>
  (
    await db.query<{ s: string }>(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
      [crypto.randomUUID(), id],
    )
  ).rows[0]?.s;
const habido = (db: PGlite) =>
  db.query(
    "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
  );

/** Una persona del equipo con su segundo paso dado en su sesión. */
async function equipo(db: PGlite): Promise<{ cuenta: string; sesion: string }> {
  const cuenta = await cuentaDePrueba(db);
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
    [cuenta],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  return { cuenta, sesion };
}

async function aprobar(
  db: PGlite,
  t: { cuenta: string; sesion: string },
  aviso: string,
): Promise<void> {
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

/** Un aviso del negocio, publicado y aprobado por el equipo: visible. */
async function avisoVisible(
  db: PGlite,
  g: Negocio,
  t: { cuenta: string; sesion: string },
  puesto = "Ayudante de cocina",
) {
  const id = crypto.randomUUID();
  const s = await enNegocio(db, g, async () => {
    await habido(db);
    await guardar(db, g, id, puesto);
    return publicar(db, id);
  });
  if (s === "en_revision") await aprobar(db, t, id);
  return id;
}

const publico = async (db: PGlite, id: string) =>
  (
    await db.query<{ situacion: string; puesto: string; ruc: boolean }>(
      "select situacion, puesto, tiene_ruc_activo_y_habido as ruc from empleo.aviso_publicado where id = $1",
      [id],
    )
  ).rows[0];

describe("empleo entre negocios, con el dueño de las funciones sin BYPASSRLS", () => {
  let db: PGlite;
  let t: { cuenta: string; sesion: string };
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrar(db);
    t = await equipo(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-07: otro negocio, con un aviso propio del mismo id, no cierra el aviso público ajeno", async () => {
    const b = await negocioNuevo(db);
    const x = await avisoVisible(db, b, t);
    assert.strictEqual((await publico(db, x))?.situacion, "visible");

    const a = await negocioNuevo(db);
    // El id es público (aviso_publicado.id) y guardar_aviso acepta el que mande el cliente.
    await enNegocio(db, a, async () => {
      await guardar(db, a, x, "Copia");
      await db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      );
    }).catch(() => undefined);
    assert.strictEqual(
      (await publico(db, x))?.situacion,
      "visible",
      "el negocio A cerró el aviso público del negocio B",
    );
  });

  it("RF-TAL-07: otro negocio no reemplaza la cara pública de un aviso ajeno publicando con su id", async () => {
    const b = await negocioNuevo(db);
    const x = await avisoVisible(db, b, t, "Puesto de B");
    const a = await negocioNuevo(db);
    await avisoVisible(db, a, t); // A queda aprobado por el equipo
    await enNegocio(db, a, async () => {
      await guardar(db, a, x, "Puesto falso de A");
      await publicar(db, x);
    }).catch(() => undefined);
    assert.strictEqual(
      (await publico(db, x))?.puesto,
      "Puesto de B",
      "el negocio A reescribió el aviso público del negocio B",
    );
  });

  it("RF-TAL-03: lo que se publica al aprobar es lo que se revisó: la aplicación no baja el sueldo de un aviso en revisión", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    const s = await enNegocio(db, b, async () => {
      await habido(db);
      await guardar(db, b, x);
      return publicar(db, x);
    });
    assert.strictEqual(s, "en_revision");
    const codigo = await enNegocio(db, b, () =>
      codigoDeError(db, "update empleo.aviso_opcion set sueldo = 1.00 where aviso_id = $1", [x]),
    );
    await aprobar(db, t, x);
    const sueldo = (
      await db.query<{ s: string }>(
        "select sueldo::text as s from empleo.opcion_publicada where aviso_publicado_id = $1 and estado = 'activo'",
        [x],
      )
    ).rows[0]?.s;
    assert.strictEqual(
      sueldo,
      "1300.00",
      `salió al público un sueldo bajo el mínimo (update directo: ${codigo ?? "aceptado"})`,
    );
  });

  it("RF-TAL-04: aprobar un aviso de un negocio cuyo RUC dejó de estar activo y habido no lo muestra", async () => {
    const b = await negocioNuevo(db);
    const x = crypto.randomUUID();
    await enNegocio(db, b, async () => {
      await habido(db);
      await guardar(db, b, x);
      await publicar(db, x);
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', now())",
      );
    });
    await aprobar(db, t, x);
    const p = await publico(db, x);
    assert.notStrictEqual(
      p?.situacion,
      "visible",
      "un aviso sin RUC activo y habido quedó visible",
    );
  });

  it("RF-TAL-04: un integrante sin permiso de publicar no anota la consulta del RUC", async () => {
    const b = await negocioNuevo(db);
    const x = await avisoVisible(db, b, t);
    // Un vendedor: membresía activa con el rol vendedor, que no trae talento.publicar_avisos.
    const vendedor = await cuentaDePrueba(db);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [b.negocio, m, vendedor],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'vendedor')",
      [b.negocio, m],
    );
    const codigo = await enNegocio(
      db,
      b,
      () =>
        codigoDeError(
          db,
          "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'inventada', now())",
        ),
      vendedor,
    );
    assert.strictEqual(codigo, "CV044", "el vendedor anotó el RUC");
    assert.strictEqual((await publico(db, x))?.situacion, "visible");
  });
});

describe("empleo entre negocios, con el dueño de las funciones como el postgres de Supabase (BYPASSRLS)", () => {
  let db: PGlite;
  let t: { cuenta: string; sesion: string };
  beforeAll(async () => {
    db = await baseVacia();
    await db.exec(
      // Como el postgres de Supabase, también es el dueño de la base (BD-05).
      "create role migrador_como_supabase login createrole nosuperuser bypassrls; alter database postgres owner to migrador_como_supabase;",
    );
    await aplicarMigraciones(
      (sql) => db.exec(sql),
      await migracionesDe("talento-comunidad"),
      "migrador_como_supabase",
    );
    await sembrar(db);
    t = await equipo(db);
  }, 120_000);
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-07: cerrar_aviso con el id público de otro negocio no lo cierra (CV043)", async () => {
    const b = await negocioNuevo(db);
    const x = await avisoVisible(db, b, t);
    const a = await negocioNuevo(db);
    const codigo = await enNegocio(db, a, () =>
      codigoDeError(
        db,
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), x],
      ),
    );
    assert.strictEqual(codigo, "CV043", "cerrar_aviso encontró el aviso de otro negocio");
    assert.strictEqual((await publico(db, x))?.situacion, "visible");
  });

  it("RF-TAL-05: las publicaciones del mes se cuentan por negocio, no en toda la base", async () => {
    const a = await negocioNuevo(db);
    await avisoVisible(db, a, t);
    for (let i = 0; i < 3; i++) {
      const c = await negocioNuevo(db);
      await avisoVisible(db, c, t);
    }
    // A gastó 1 de 3 (plan gratis); los otros tres negocios no cuentan.
    const id = crypto.randomUUID();
    const codigo = await enNegocio(db, a, async () => {
      await guardar(db, a, id);
      return codigoDeError(
        db,
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), id],
      );
    });
    assert.strictEqual(codigo, null, `A no pudo publicar: ${codigo}`);
  });
});
