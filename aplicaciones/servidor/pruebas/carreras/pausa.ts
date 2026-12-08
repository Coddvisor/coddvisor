// Una pausa para las carreras de anonimizar_vencidos: detiene al que olvida el
// perfil de una cuenta, dentro de su transacción y con lo que ya trabó, hasta
// que la prueba lo suelta. No es una espera de candado: el trabajo no la corta
// con su lock_timeout corto (RF-TAL-20), así que la prueba puede meter otra
// operación justo en ese punto. Solo para la base de prueba de Supabase.
import type postgres from "postgres";

/** Espera hasta que alguna conexión esté en la pausa. */
async function esperarLaPausa(dueno: postgres.Sql) {
  for (let i = 0; i < 400; i++) {
    const [f] = await dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep'`;
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("Nadie llegó a la pausa");
}

/**
 * Pone la pausa en el perfil de la cuenta: quien lo vacíe se detiene ahí.
 * Devuelve cómo esperar a que llegue y cómo soltarlo.
 */
export async function pausarAlOlvidarElPerfil(dueno: postgres.Sql, cuenta: string) {
  if (!/^[0-9a-f-]{36}$/.test(cuenta)) throw new Error(`Cuenta inválida: ${cuenta}`);
  const nombre = `pausa_${crypto.randomUUID().replaceAll("-", "")}`;
  await dueno.unsafe(`
    create table if not exists public.pausa_de_prueba (nombre text primary key);
    grant select on public.pausa_de_prueba to public;
    create or replace function public.pausa_de_prueba() returns trigger language plpgsql as $f$
    begin
      while exists (select 1 from public.pausa_de_prueba p where p.nombre = tg_argv[0]) loop
        perform pg_catalog.pg_sleep(0.02);
      end loop;
      return new;
    end
    $f$;`);
  await dueno.unsafe("insert into public.pausa_de_prueba (nombre) values ($1)", [nombre]);
  await dueno.unsafe(
    `create trigger ${nombre} before update on empleo.perfil_postulante for each row
       when (old.cuenta_id = '${cuenta}'::uuid) execute function public.pausa_de_prueba('${nombre}')`,
  );
  return {
    llego: () => esperarLaPausa(dueno),
    soltar: async () => {
      await dueno.unsafe("delete from public.pausa_de_prueba where nombre = $1", [nombre]);
    },
  };
}
