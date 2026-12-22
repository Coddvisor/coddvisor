// RNF-PRO-05 (R9, T35): el migrador de Talento contra la imagen de Supabase de
// la base real (17.12), con el «postgres» de la imagen, que no es superusuario,
// como en el proyecto de Talento. Es el ensayo que PGlite no puede dar: la
// primera corrida, con todo lo anterior al registro en una sola transacción,
// y la siembra del Perú, con el rol que de verdad migra.
//
// La entrada es la misma que corre el flujo (migrarTalento). La conexión es
// la de un contenedor que se tira al terminar: nada de esto toca una base real.
import { leerCandado, migracionesDe } from "@coddvisor/base";
import postgres from "postgres";
import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrarTalento } from "../../src/migrar-talento.ts";
import { conectar, IMAGEN, migrarComoPostgres } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let dueno: postgres.Sql;

async function arrancar(): Promise<{ contenedor: StartedTestContainer; base: string }> {
  const c = await new GenericContainer(IMAGEN)
    .withEnvironment({ POSTGRES_PASSWORD: "postgres" })
    .withExposedPorts(5432)
    .withCommand(["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"])
    .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/, 2))
    .withStartupTimeout(180_000)
    .start();
  return { contenedor: c, base: `${c.getHost()}:${c.getMappedPort(5432)}/postgres` };
}

beforeAll(async () => {
  const { contenedor: c, base } = await arrancar();
  contenedor = c;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
}, 300_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

/** Lo que dice cómo quedó una base, sin sus datos de corrida: objetos, permisos, restricciones y disparadores. */
async function retrato(sql: postgres.Sql): Promise<string[]> {
  const filas = await sql.unsafe<{ linea: string }[]>(`
    select 'objeto ' || n.nspname || '.' || c.relname || ':' || c.relkind::text || ' ' || coalesce(array_to_string(c.relacl, ','), '') as linea
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('nucleo','control','identidad','portero','empleo','tesoreria','configuracion','cola','pgmq')
    union all
    select 'funcion ' || n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') '
           || md5(pg_get_functiondef(p.oid)) || coalesce(array_to_string(p.proacl, ','), '')
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('nucleo','control','identidad','portero','empleo','tesoreria','configuracion','cola','pgmq')
       and p.prokind in ('f', 'p')
    union all
    select 'restriccion ' || n.nspname || '.' || c.conname || ' ' || pg_get_constraintdef(c.oid)
           || ' diferible=' || c.condeferrable::text || ' diferida=' || c.condeferred::text
      from pg_constraint c join pg_namespace n on n.oid = c.connamespace
     where n.nspname in ('nucleo','control','identidad','portero','empleo','tesoreria','configuracion','cola','pgmq')
    union all
    select 'disparador ' || tgname || ' ' || tgenabled::text || ' ' || pg_get_triggerdef(oid)
      from pg_trigger where not tgisinternal
    order by 1`);
  return filas.map((f) => f.linea);
}

describe("RNF-PRO-05: el migrador de Talento en la imagen de Supabase", () => {
  it("RNF-PRO-05: quien migra no es superusuario, como en el proyecto de Talento", async () => {
    const migrador = postgres(conexion, { prepare: false, max: 1 });
    try {
      const [r] = await migrador<
        { super: boolean }[]
      >`select rolsuper as super from pg_roles where rolname = current_user`;
      expect(r?.super).toBe(false);
    } finally {
      await migrador.end();
    }
  });

  it("RNF-PRO-05: solo mirar dice qué aplicaría y la base queda vacía", async () => {
    const dicho: string[] = [];
    const aplicadas = await migrarTalento({ conexion, ensayo: true, soloMirar: true }, (l) =>
      dicho.push(l),
    );
    expect(aplicadas).toEqual([]);
    const todas = await migracionesDe("talento-comunidad");
    for (const m of todas) expect(dicho).toContain(`  se aplicaría: ${m.nombre}`);
    const [r] = await dueno`select to_regnamespace('nucleo') is not null as hay`;
    expect(r?.hay).toBe(false);
  });

  it("RNF-PRO-05: la primera vez aplica todas y las anota; la segunda no aplica nada", async () => {
    const todas = (await migracionesDe("talento-comunidad")).map((m) => m.nombre);
    const dicho: string[] = [];
    const primera = await migrarTalento({ conexion, ensayo: true, soloMirar: false }, (l) =>
      dicho.push(l),
    );
    expect(primera).toEqual(todas);
    const anotadas = await dueno.unsafe<{ nombre: string; rol: string }[]>(
      "select nombre, rol_que_aplico as rol from control.migracion_aplicada order by nombre",
    );
    expect(anotadas.map((a) => a.nombre)).toEqual(todas);
    expect(new Set(anotadas.map((a) => a.rol))).toEqual(new Set(["postgres"]));
    // T8 (plan «Cada migración dice para qué base es»): con lo del ERP en
    // migraciones-gestion/ (el retiro de Talento, por lo menos), la corrida
    // anota exactamente el sello de la base pública, nada del ERP, y Talento
    // sigue entero.
    const sello = await leerCandado("talento-comunidad");
    expect(anotadas.map((a) => a.nombre)).toEqual(Object.keys(sello).sort());
    const delErp = (await migracionesDe("gestion")).filter((m) => sello[m.nombre] === undefined);
    expect(delErp.length).toBeGreaterThan(0);
    for (const m of delErp) expect(anotadas.map((a) => a.nombre)).not.toContain(m.nombre);
    const [talento] = await dueno`select to_regnamespace('empleo') is not null as hay,
      to_regclass('control.cuenta') is not null as cuenta,
      to_regclass('control.visita_por_hora') is not null as visitas`;
    expect(talento).toEqual({ hay: true, cuenta: true, visitas: true });

    const segunda: string[] = [];
    expect(
      await migrarTalento({ conexion, ensayo: true, soloMirar: false }, (l) => segunda.push(l)),
    ).toEqual([]);
    expect(segunda.some((l) => l.includes("No hay migraciones nuevas"))).toBe(true);
    // El registro de la corrida es público: ninguna línea lleva la conexión.
    for (const l of [...dicho, ...segunda])
      expect(l).not.toMatch(/postgres(ql)?:\/\/|supabase_admin/);
  }, 240_000);

  it("RNF-PRO-05: siembra el Perú con el rol que migra, y repetido no duplica nada", async () => {
    const [m] = await dueno`select count(*)::int as n from nucleo.moneda where codigo = 'PEN'`;
    expect(m?.n).toBe(1);
    const [p] =
      await dueno`select count(*)::int as n from nucleo.parametro_legal where pais_codigo = 'PE'`;
    expect(p?.n).toBeGreaterThan(0);
    const [t] =
      await dueno`select count(*)::int as n from tesoreria.medio_de_fabrica where pais_codigo = 'PE'`;
    expect(t?.n).toBeGreaterThan(0);
    const antes =
      await dueno`select (select count(*) from nucleo.parametro_legal) as a, (select count(*) from tesoreria.medio_de_fabrica) as b`;
    await migrarTalento({ conexion, ensayo: true, soloMirar: false }, () => {});
    const despues =
      await dueno`select (select count(*) from nucleo.parametro_legal) as a, (select count(*) from tesoreria.medio_de_fabrica) as b`;
    expect(despues[0]).toEqual(antes[0]);
  });

  it("RNF-PRO-05: la primera corrida (una sola transacción) deja la misma base que archivo por archivo", async () => {
    const { contenedor: otro, base } = await arrancar();
    const otroDueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
    try {
      await migrarComoPostgres(base, await migracionesDe("talento-comunidad"));
      expect(await retrato(dueno)).toEqual(await retrato(otroDueno));
    } finally {
      await otroDueno.end();
      await otro.stop();
    }
  }, 300_000);

  it("RNF-PRO-05: a una base con las migraciones del sistema (otra historia) no la toca", async () => {
    await dueno.unsafe(
      "insert into control.migracion_aplicada (nombre, huella) values ('20261126234000_registro_de_migraciones.sql', decode(repeat('ab', 32), 'hex'))",
    );
    await expect(
      migrarTalento({ conexion, ensayo: true, soloMirar: false }, () => {}),
    ).rejects.toThrow(/que no está en el repositorio/);
  });
});
