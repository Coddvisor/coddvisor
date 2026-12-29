// Una persona que postula mientras se aplica la migración de las listas de R45
// no pierde su postulación por un bloqueo mutuo (RF-TAL-10; la misma regla de
// migracion-r11-con-trafico.test.ts: se deshace la migración, nunca la persona).
import { migracionesDe } from "@coddvisor/base";
import {
  avisoVisible,
  consentimiento,
  equipo,
  LLAVE,
  negocioNuevo,
  opcionDe,
  personaConPerfil,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import postgres from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseComoPglite, baseComoPglite } from "./base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase, migrarComoPostgres } from "./supabase.ts";

const LISTAS = "20270209160000_las_listas_del_perfil.sql";
let b: BaseDeSupabase | undefined;
let base: string;
let d: BaseComoPglite;
let todas: Awaited<ReturnType<typeof migracionesDe>>;

beforeAll(async () => {
  todas = await migracionesDe("talento-comunidad");
  const viejas = todas.filter((m) => m.nombre < LISTAS);
  b = await baseDeSupabase(entornoDePrueba(), undefined, viejas);
  base = b.base;
  d = baseComoPglite(base);
  await sembrarTalento(d.db);
}, 300_000);
afterAll(async () => {
  await d?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const conectar = (usuario: string) =>
  postgres(`postgres://${usuario}:postgres@${base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });

async function hasta(que: string, condicion: string) {
  for (let i = 0; i < 800; i++) {
    const { rows } = await d.db.query<{ ok: boolean }>(`select (${condicion}) as ok`);
    if (rows[0]?.ok) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`No pasó: ${que}`);
}

it("RF-TAL-10: quien postula mientras se aplica la migración de las listas no pierde su postulación por un bloqueo mutuo", async () => {
  const aviso = await avisoVisible(d.db, await negocioNuevo(d.db), await equipo(d.db));
  const cuenta = await personaConPerfil(d.db);
  const { opcion, version } = await opcionDe(d.db, aviso);
  const numero = await consentimiento(d.db);
  await d.db.exec(`
    create table public.pausa (n int); insert into public.pausa values (1); grant select on public.pausa to public;
    create function public.pausa() returns trigger language plpgsql as $f$ begin
      while exists (select 1 from public.pausa) loop perform pg_catalog.pg_sleep(0.01); end loop; return null; end $f$;
    create trigger pausa before insert on empleo.politica for each statement execute function public.pausa();`);

  // 1. La migración ya trabó empleo.politica y se detiene en su insert.
  const migracion = migrarComoPostgres(
    base,
    todas.filter((m) => m.nombre === LISTAS),
  ).then(
    () => "aplicada",
    (e: Error) => `falló ${(e.cause as { code?: string } | undefined)?.code}`,
  );
  await hasta(
    "la pausa",
    "exists (select 1 from pg_stat_activity where wait_event = 'PgSleep' and usename = 'postgres')",
  );
  // 2. La persona postula como la ruta: lee consentimiento_version y espera a politica.
  const persona = conectar("supabase_admin");
  const postulo = persona
    .begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_app");
      await tx.unsafe("set local lock_timeout = '3s'");
      await tx.unsafe("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      await tx.unsafe("select empleo.postular($1, $2, $3, $4)", [
        crypto.randomUUID(),
        opcion,
        version,
        numero,
      ]);
      return "postuló";
    })
    .catch((e: { code?: string }) => `falló ${e.code}`);
  await hasta("la espera de la persona", "exists (select 1 from pg_locks where not granted)");
  // 3. La migración sigue y pide consentimiento_version, que la persona ya leyó.
  await d.db.exec("delete from public.pausa");
  const r = { postular: await postulo, migracion: await migracion };
  await persona.end();
  expect(r).toEqual({ postular: "postuló", migracion: "aplicada" });
}, 60_000);
