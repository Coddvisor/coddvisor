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
import { listarMigraciones } from "@coddvisor/base";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  consentimientoVigente,
  fichaDe,
  negocio,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
import { migrarComoPostgres } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const R11 = "20261216090000_puerta_del_negocio.sql";
// La primera migración de «Entrar con Google»: trae las dos columnas de la
// sesión que el servidor de hoy lee. Esta prueba migra hasta antes de ella.
const ACCESO_AL_SISTEMA = "20261222090000_acceso_al_sistema.sql";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let todas: Awaited<ReturnType<typeof listarMigraciones>>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  todas = await listarMigraciones();
  expect(todas.some((m) => m.nombre === R11)).toBe(true);
  t = await talentoEnSupabase(
    google,
    todas.filter((m) => m.nombre < R11),
  );
  // El servidor de hoy lee de la sesión dos columnas que la base de antes de
  // R11 no tiene. Se ponen como las deja esa migración a las sesiones de
  // antes, y la prueba migra solo hasta antes de ella: la persona postula
  // mientras se migra, y su sesión se lee en ese momento.
  await t.dueno(
    "alter table control.sesion add column sistema_codigo text not null default 'talento', add column ultimo_uso_en timestamptz",
  );
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

/** Una pausa que detiene a quien migra («postgres») al actualizar una postulación. */
async function pausarLaMigracion() {
  await t.dueno(`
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
        const [f] = await t.dueno<{ n: number }>(
          "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep' and usename = 'postgres'",
        );
        if ((f?.n ?? 0) > 0) return;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error("La migración no llegó a la pausa");
    },
    soltar: () => t.dueno("delete from public.pausa_de_migracion"),
  };
}

const deadlocks = async () =>
  (
    await t.dueno<{ n: number }>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;

describe("RF-TAL-10: la migración de R11 traba todo lo suyo antes de su relleno", () => {
  it("RF-TAL-10: una persona que postula mientras se aplica R11 no pierde su postulación por un bloqueo mutuo con la migración", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    await postulada(t, await personaConPerfil(t), aviso);
    // Quien postula durante la migración ya tiene su ficha y el consentimiento en pantalla.
    const otra = await personaConPerfil(t);
    const { opcionId, numeroDeVersion } = await fichaDe(t, aviso);
    const consentimiento = await consentimientoVigente(t);
    const antes = await deadlocks();

    // 1 y 2. La migración entra y se detiene en su relleno, con sus tablas trabadas.
    const pausa = await pausarLaMigracion();
    const migracion = migrarComoPostgres(
      t.b.base,
      todas.filter((m) => m.nombre >= R11 && m.nombre < ACCESO_AL_SISTEMA),
    ).then(
      () => "aplicada",
      (e: unknown) => `falló: ${String((e as Error).cause ?? e)}`,
    );
    await pausa.llego();

    // 3. La otra persona postula y espera a la migración.
    const postulo = otra.n.pedir("/api/talento/postulaciones", {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        opcionId,
        numeroDeVersion,
        consentimiento,
      }),
    });
    await t.esperarEsperas(1);
    // 4. La migración sigue y termina; después entra la postulación.
    await pausa.soltar();
    const [r, m] = await Promise.all([postulo, migracion]);
    const texto = await r.text();
    await new Promise((res) => setTimeout(res, 600)); // las estadísticas se publican al terminar

    expect({
      postular: `${r.status} ${texto}`.slice(0, 120),
      migracion: m.slice(0, 160),
      deadlocks: (await deadlocks()) - antes,
    }).toEqual({
      postular: expect.stringMatching(/^201 /),
      migracion: "aplicada",
      deadlocks: 0,
    });
  });
});
