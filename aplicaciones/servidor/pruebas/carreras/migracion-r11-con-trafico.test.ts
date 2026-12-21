// Una persona que postula mientras se aplica la migración de R11 no pierde
// su postulación por un bloqueo mutuo con ella (RF-TAL-10; plan, decisión 10:
// con tráfico, la migración se deshace entera y se reintenta, nunca la
// persona). Lo encontró la revisión adversaria de R11: la migración trababa
// las cinco tablas de la postulación, hacía el relleno y recién después pedía
// aviso_publicado_de, bloqueo y las tablas de las políticas, que postular lee
// antes. Ahora las traba todas al empezar.
//
// Orden forzado, sin esperas por suerte:
// 1. La base nace sin R11, con una postulación enviada (para que haya relleno).
// 2. Una pausa de prueba detiene la migración dentro de su relleno.
// 3. Otra persona postula y espera a la migración.
// 4. Se suelta la migración: termina, y la postulación entra después.
// Corre sobre la imagen de Supabase (PostgreSQL 17).
// Los datos se arman solo con SQL, con las ayudas de la base, y la persona
// postula con la misma puerta y los mismos ajustes que la ruta (el rol de la
// aplicación, el portero y lock_timeout de 3 s): el servidor de hoy lee los
// nombres de columna de hoy, que una base de antes de R11 no tiene (BD-08, R10).
import { migracionesDe } from "@coddvisor/base";
import {
  avisoVisible,
  consentimiento,
  equipo,
  LLAVE,
  negocioNuevo,
  opcionDe,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import { ESPERA_POR_UN_CANDADO } from "@coddvisor/identidad/servidor";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseComoPglite, baseComoPglite } from "./base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

const R11 = "20261216090000_puerta_del_negocio.sql";

let b: BaseDeSupabase;
let base: BaseComoPglite;
let todas: Awaited<ReturnType<typeof migracionesDe>>;

beforeAll(async () => {
  todas = await migracionesDe("talento-comunidad");
  expect(todas.some((m) => m.nombre === R11)).toBe(true);
  b = await baseDeSupabase(
    entornoDePrueba(),
    undefined,
    todas.filter((m) => m.nombre < R11),
  );
  base = baseComoPglite(b.base);
  await sembrarTalento(base.db);
}, 300_000);
afterAll(async () => {
  await base?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const dueno = async <T>(sql: string): Promise<T[]> => [...(await b.dueno.unsafe(sql))] as T[];

/** Una pausa que detiene a quien migra («postgres») al actualizar una postulación. */
async function pausarLaMigracion() {
  await dueno(`
    create table public.pausa_de_migracion (nombre text primary key);
    grant select on public.pausa_de_migracion to public;
    insert into public.pausa_de_migracion values ('relleno');
    create function public.pausa_de_migracion() returns trigger language plpgsql as $f$
    begin
      if current_user = 'postgres' then
        while exists (select 1 from public.pausa_de_migracion) loop
          perform pg_catalog.pg_sleep(0.02);
        end loop;
      end if;
      return new;
    end
    $f$;
    create trigger pausa_de_migracion before update on empleo.postulacion
      for each row execute function public.pausa_de_migracion();`);
  return {
    async llego() {
      for (let i = 0; i < 400; i++) {
        const [f] = await dueno<{ n: number }>(
          "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep' and usename = 'postgres'",
        );
        if ((f?.n ?? 0) > 0) return;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error("La migración no llegó a la pausa");
    },
    soltar: () => dueno("delete from public.pausa_de_migracion"),
  };
}

/** Espera a que n conexiones distintas esperen un candado. */
async function esperarEsperas(n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await dueno<{ n: number }>(
      "select count(distinct pid)::int as n from pg_locks where not granted",
    );
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas`);
}

const deadlocks = async () =>
  (
    await dueno<{ n: number }>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;

/** Postula como la ruta: el rol de la aplicación, su espera por un candado y el portero. */
async function postularComoLaRuta(
  cuenta: string,
  opcion: string,
  version: number,
  numero: number,
): Promise<string> {
  const sql = postgres(`postgres://prueba_servidor:prueba@${b.base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    return (await sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_app");
      await tx.unsafe(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`);
      await tx.unsafe("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const [f] = await tx.unsafe<{ id: string }[]>(
        "select empleo.postular($1, $2, $3, $4) as id",
        [crypto.randomUUID(), opcion, version, numero],
      );
      return f?.id ?? "";
    })) as string;
  } finally {
    await sql.end();
  }
}

describe("RF-TAL-10: la migración de R11 traba todo lo suyo antes de su relleno", () => {
  it("RF-TAL-10: una persona que postula mientras se aplica R11 no pierde su postulación por un bloqueo mutuo con la migración", async () => {
    const { db } = base;
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, await equipo(db));
    await postularComo(db, await personaConPerfil(db), aviso);
    // Quien postula durante la migración ya tiene su ficha y el consentimiento en pantalla.
    const otra = await personaConPerfil(db);
    const { opcion, version } = await opcionDe(db, aviso);
    const numero = await consentimiento(db);
    const antes = await deadlocks();

    // 1 y 2. La migración entra y se detiene en su relleno, con sus tablas trabadas.
    const pausa = await pausarLaMigracion();
    const migracion = migrarComoPostgres(
      b.base,
      todas.filter((m) => m.nombre >= R11),
    ).then(
      () => "aplicada",
      (e: unknown) => `falló: ${String((e as Error).cause ?? e)}`,
    );
    await pausa.llego();

    // 3. La otra persona postula y espera a la migración.
    const postulo = postularComoLaRuta(otra, opcion, version, numero).then(
      (id) => `postuló ${id ? "con su id" : "sin id"}`,
      (e: unknown) => `falló: ${String((e as Error).message ?? e)}`,
    );
    await esperarEsperas(1);
    // 4. La migración sigue y termina; después entra la postulación.
    await pausa.soltar();
    const [p, m] = await Promise.all([postulo, migracion]);
    await new Promise((res) => setTimeout(res, 600)); // las estadísticas se publican al terminar

    expect({
      postular: p.slice(0, 160),
      migracion: m.slice(0, 160),
      deadlocks: (await deadlocks()) - antes,
    }).toEqual({
      postular: "postuló con su id",
      migracion: "aplicada",
      deadlocks: 0,
    });
  });
});
