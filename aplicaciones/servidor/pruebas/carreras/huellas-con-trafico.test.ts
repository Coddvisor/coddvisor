// RF-TAL-10 (R21, revisión de concurrencia): una persona que retira su
// postulación mientras se aplican las marcas de las huellas no la pierde por
// un bloqueo mutuo con la migración (R11, decisiones 10 y 15: «con tráfico, la
// migración se deshace entera y se reintenta, nunca la persona»).
//
// empleo.retirar_postulacion toma empleo.operacion_de_persona (lee y vacía
// operacion_de_persona_hecha y la huella de sus mensajes) antes que
// empleo.operacion (la huella de los mensajes del negocio).
// empleo.olvidar_persona_de las toma al revés. Por eso cada marca va en su
// propia migración, con una sola tabla: el migrador aplica cada una en su
// transacción, y la migración nunca tiene una tabla trabada mientras espera
// otra. Cuando las tres iban en un archivo, la primera prueba daba
// «40P01 deadlock detected» a la persona.
//
// Orden forzado, sin esperas por suerte:
// 1. La base nace sin las marcas, con una postulación enviada.
// 2. La persona retira y se detiene después de tocar operacion_de_persona.
// 3. La migración cambia empleo.operacion y se detiene, con ella trabada (lo
//    que en la base real dura su lectura de empleo.operacion).
// 4. La persona sigue y espera a la migración en empleo.operacion.
// 5. La migración sigue: termina su transacción sin pedir otra tabla, la
//    persona retira, y la marca siguiente espera a la persona.
//
// Corre sobre la imagen de Supabase (PostgreSQL 17). Con CARRERA_PG17_LOCAL
// («host:puerto» de un PostgreSQL 17 desechable, con supabase_admin
// superusuario y postgres sin superusuario, clave «postgres» los dos) corre
// sobre esa base, sin Docker.

import { createHash } from "node:crypto";
import { type Migracion, migracionesDe, migrar } from "@coddvisor/base";
import {
  avisoVisible,
  equipo,
  LLAVE,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import { ESPERA_POR_UN_CANDADO } from "@coddvisor/identidad/servidor";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { ejecutorDe } from "../../src/conexion-de-talento.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { baseComoPglite } from "./base-como-pglite.ts";
import { baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

/** La primera de las tres marcas de las huellas: empleo.operacion. */
const MARCAS = "20270111100000_la_huella_de_cada_operacion_es_personal.sql";
const LOCAL = process.env.CARRERA_PG17_LOCAL;

const cierres: (() => Promise<unknown>)[] = [];
afterAll(async () => {
  for (const c of cierres.reverse()) await c().catch(() => undefined);
});

interface Base {
  base: string;
  dueno: postgres.Sql;
}

/** Una base con todo lo anterior a la migración, aplicado y anotado como lo deja el migrador. */
async function baseSinLaMigracion(previas: readonly Migracion[]): Promise<Base> {
  let b: Base;
  if (LOCAL) {
    const nombre = `carrera_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const admin = postgres(`postgres://supabase_admin:postgres@${LOCAL}/postgres`, {
      prepare: false,
      max: 1,
      onnotice: () => {},
    });
    await admin.unsafe(`create database ${nombre} owner postgres`);
    await admin.unsafe(
      "do $$ begin if not exists (select 1 from pg_roles where rolname = 'prueba_servidor') then create role prueba_servidor login password 'prueba' nosuperuser nobypassrls; end if; end $$",
    );
    await admin.end();
    const base = `${LOCAL}/${nombre}`;
    await migrarComoPostgres(base, previas);
    const dueno = postgres(`postgres://supabase_admin:postgres@${base}`, {
      prepare: false,
      onnotice: () => {},
    });
    await dueno.unsafe("grant coddvisor_app to prueba_servidor");
    b = { base, dueno };
  } else {
    const s = await baseDeSupabase(entornoDePrueba(), undefined, previas);
    cierres.push(() => s.contenedor.stop());
    b = { base: s.base, dueno: s.dueno };
  }
  cierres.push(() => b.dueno.end());
  // Lo aplicado, anotado como lo anota el migrador: así migrar() solo ve lo nuevo.
  for (const m of previas)
    await b.dueno.unsafe(
      "insert into control.migracion_aplicada (nombre, huella) values ($1, pg_catalog.decode($2, 'hex'))",
      [m.nombre, createHash("sha256").update(m.sql).digest("hex")],
    );
  return b;
}

/** Las dos pausas: la persona al vaciar la conversación, y la migración después de cambiar empleo.operacion. */
async function pausas(b: Base) {
  await b.dueno.unsafe(`
    create table public.pausa (nombre text primary key);
    grant select on public.pausa to public;
    create function public.pausa_de_la_persona() returns trigger language plpgsql as $f$
    begin
      if pg_catalog.current_setting('prueba.pausar', true) = 'si' then
        while exists (select 1 from public.pausa where nombre = 'persona') loop
          perform pg_catalog.pg_sleep(0.02);
        end loop;
      end if;
      return null;
    end
    $f$;
    create trigger pausa_de_la_persona before update on empleo.mensaje
      for each statement execute function public.pausa_de_la_persona();
    create function public.pausa_de_la_migracion() returns event_trigger language plpgsql as $f$
    begin
      if exists (select 1 from pg_catalog.pg_event_trigger_ddl_commands() c
                 where c.objid = 'empleo.operacion'::regclass) then
        while exists (select 1 from public.pausa where nombre = 'migracion') loop
          perform pg_catalog.pg_sleep(0.02);
        end loop;
      end if;
    end
    $f$;
    create event trigger pausa_de_la_migracion on ddl_command_end when tag in ('ALTER TABLE')
      execute function public.pausa_de_la_migracion();`);
  const llego = async (quien: string) => {
    for (let i = 0; i < 400; i++) {
      const [f] = await b.dueno.unsafe<{ n: number }[]>(
        "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep' and usename = $1 and datname = current_database()",
        [quien],
      );
      if ((f?.n ?? 0) > 0) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`${quien} no llegó a su pausa`);
  };
  return {
    poner: (nombre: string) => b.dueno.unsafe("insert into public.pausa values ($1)", [nombre]),
    soltar: (nombre: string) =>
      b.dueno.unsafe("delete from public.pausa where nombre = $1", [nombre]),
    llego,
  };
}

/** Espera a que alguien espere un candado de esa tabla. */
async function esperaPor(b: Base, tabla: string) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from pg_locks where not granted and relation = $1::regclass and database = (select oid from pg_database where datname = current_database())",
      [tabla],
    );
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`Nadie esperó por ${tabla}`);
}

const deadlocks = async (b: Base) =>
  (
    await b.dueno.unsafe<{ n: number }[]>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;

/** Retira como la ruta: el rol de la aplicación, su espera por un candado y el portero. */
async function retirarComoLaRuta(b: Base, cuenta: string, postulacion: string): Promise<string> {
  const sql = postgres(`postgres://prueba_servidor:prueba@${b.base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    return (await sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_app");
      await tx.unsafe(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`);
      await tx.unsafe("select pg_catalog.set_config('prueba.pausar', 'si', true)");
      await tx.unsafe("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const [f] = await tx.unsafe<{ s: string }[]>(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista') as s",
        [crypto.randomUUID(), postulacion],
      );
      return f?.s ?? "";
    })) as string;
  } finally {
    await sql.end();
  }
}

/** Una persona con una postulación enviada, lista para retirarla. */
async function personaQuePostulo(b: Base) {
  const base = baseComoPglite(b.base);
  cierres.push(() => base.cerrar());
  await sembrarTalento(base.db);
  const g = await negocioNuevo(base.db);
  const aviso = await avisoVisible(base.db, g, await equipo(base.db));
  const cuenta = await personaConPerfil(base.db);
  const postulacion = await postularComo(base.db, cuenta, aviso);
  return { cuenta, postulacion };
}

/** El migrador de la base real (paquetes/base/migrar.ts), con el «postgres» del proyecto. */
async function migrarComoElFlujo(b: Base, todas: readonly Migracion[], lineas: string[]) {
  const sql = postgres(`postgres://postgres:postgres@${b.base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    await migrar({
      migraciones: todas,
      // El sello no es lo que se prueba aquí: el de cada archivo tal como está.
      candado: Object.fromEntries(
        todas.map((m) => [m.nombre, createHash("sha256").update(m.sql).digest("hex")]),
      ),
      ejecutor: ejecutorDe(sql),
      informar: (l) => lineas.push(l),
      pausaEntreIntentos: 200,
    });
    return "aplicada";
  } finally {
    await sql.end();
  }
}

const textoDe = (e: unknown) => {
  const x = e as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const c = x.cause ?? x;
  return `falló: ${c.code ?? ""} ${c.message ?? String(e)}`.slice(0, 120);
};

describe("RF-TAL-10: retirar mientras se aplica la migración de las huellas", () => {
  it("RF-TAL-10: la persona que retira no pierde su retiro por un bloqueo mutuo con la migración (la migración se deshace y se reintenta, nunca la persona)", async () => {
    const todas = await migracionesDe("talento-comunidad");
    expect(todas.some((m) => m.nombre === MARCAS)).toBe(true);
    const b = await baseSinLaMigracion(todas.filter((m) => m.nombre < MARCAS));
    const { cuenta, postulacion } = await personaQuePostulo(b);
    const p = await pausas(b);
    const antes = await deadlocks(b);

    // 2. La persona retira y se detiene con operacion_de_persona ya tocada.
    await p.poner("persona");
    await p.poner("migracion");
    const retiro = retirarComoLaRuta(b, cuenta, postulacion).then((s) => s, textoDe);
    await p.llego("prueba_servidor");

    // 3. La migración cambia empleo.operacion y se detiene con ella trabada
    //    (o, si traba todo al empezar, espera a la persona sin haber cambiado nada).
    const lineas: string[] = [];
    const migracion = migrarComoElFlujo(b, todas, lineas).then((s) => s, textoDe);
    await Promise.any([p.llego("postgres"), esperaPor(b, "empleo.operacion_de_persona")]);

    // 4. La persona sigue y espera a la migración en empleo.operacion (o termina).
    await p.soltar("persona");
    await Promise.any([esperaPor(b, "empleo.operacion"), retiro]);

    // 5. La migración sigue y pide operacion_de_persona.
    await p.soltar("migracion");
    const [r, m] = await Promise.all([retiro, migracion]);
    await new Promise((res) => setTimeout(res, 600)); // las estadísticas se publican al terminar

    expect({ retirar: r, migracion: m, deadlocks: (await deadlocks(b)) - antes }).toEqual({
      retirar: "retirada",
      migracion: "aplicada",
      deadlocks: 0,
    });
  }, 300_000);

  // La persona tiene trabada operacion_de_persona cuando empieza a migrar: la
  // primera marca (empleo.operacion) pasa, y la segunda espera a la persona.
  // Si la espera pasa de su lock_timeout, el migrador la reintenta (55P03).
  // Con una tabla por migración no hay círculo, y no hay 40P01 que el migrador
  // no reintentaría (esEsperaPorUnCandado en paquetes/base/migrar.ts).
  it("RF-TAL-10: si la migración espera primero, ella se deshace y el migrador la reintenta; la persona retira", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const b = await baseSinLaMigracion(todas.filter((m) => m.nombre < MARCAS));
    const { cuenta, postulacion } = await personaQuePostulo(b);
    const p = await pausas(b);
    const antes = await deadlocks(b);

    await p.poner("persona");
    const retiro = retirarComoLaRuta(b, cuenta, postulacion).then((s) => s, textoDe);
    await p.llego("prueba_servidor");

    // La primera marca pasa y la segunda espera a la persona en operacion_de_persona.
    const lineas: string[] = [];
    const migracion = migrarComoElFlujo(b, todas, lineas).then((s) => s, textoDe);
    await esperaPor(b, "empleo.operacion_de_persona");

    // La persona sigue y pide empleo.operacion, que ya nadie tiene trabada.
    await p.soltar("persona");
    const [r, m] = await Promise.all([retiro, migracion]);
    await new Promise((res) => setTimeout(res, 600));

    expect({ retirar: r, migracion: m, deadlocks: (await deadlocks(b)) - antes }).toEqual({
      retirar: "retirada",
      migracion: "aplicada",
      deadlocks: 0,
    });
  }, 300_000);
});
