// Pausas para las carreras: detienen a una conexión en un punto exacto, dentro
// de su transacción y con lo que ya trabó o ya leyó, hasta que la prueba la
// suelta. No son una espera de candado: no las corta un lock_timeout corto
// (RF-TAL-20), así que la prueba puede meter otra operación justo en ese punto
// sin depender de lo rápida que sea la máquina. Solo para la base de prueba de
// Supabase.
import type postgres from "postgres";

/**
 * Una transacción que hace lo primero y se queda sin confirmar hasta que la
 * prueba la suelta, como cuando el pedido tarda en la red. `llego` se cumple
 * cuando lo primero ya pasó, o falla con su error. Ver la transacción abierta
 * en pg_stat_activity no alcanza: ya lo está antes de su primera escritura, y
 * en una máquina lenta lo otro llegaba antes y no había carrera.
 */
export function transaccionDetenida(
  sql: postgres.Sql,
  primero: (t: postgres.TransactionSql) => Promise<unknown>,
  despues: (t: postgres.TransactionSql) => Promise<unknown> = async () => {},
) {
  let seguir: () => void = () => {};
  const sigue = new Promise<void>((r) => {
    seguir = r;
  });
  let avisar: () => void = () => {};
  const aviso = new Promise<void>((r) => {
    avisar = r;
  });
  const p = sql.begin(async (t) => {
    await primero(t);
    avisar();
    await sigue;
    await despues(t);
  });
  return { p, llego: Promise.race([aviso, p]), seguir };
}

/** Espera hasta que alguna conexión, o la del pid, esté en la pausa. */
async function esperarLaPausa(dueno: postgres.Sql, pid: number | null = null) {
  for (let i = 0; i < 400; i++) {
    const [f] = await dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event = 'PgSleep' and (${pid}::int is null or pid = ${pid}::int)`;
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("Nadie llegó a la pausa");
}

/**
 * Pone la pausa en una postulación: quien la vacíe (o la cambie) se detiene
 * ahí, con la fila ya trabada. Devuelve cómo esperar a que llegue y cómo soltarlo.
 */
export function pausarAlVaciarLaPostulacion(dueno: postgres.Sql, postulacion: string) {
  return pausarEn(dueno, "empleo.postulacion", "id", postulacion);
}

/**
 * Pone la pausa en el perfil de la cuenta: quien lo vacíe se detiene ahí.
 * Devuelve cómo esperar a que llegue y cómo soltarlo.
 */
export function pausarAlOlvidarElPerfil(dueno: postgres.Sql, cuenta: string) {
  return pausarEn(dueno, "empleo.perfil_postulante", "cuenta_id", cuenta);
}

/** Pone la pausa en un llamado de Mi gente: quien lo cambie se detiene con esa fila ya trabada. */
export function pausarAlCambiarElLlamado(dueno: postgres.Sql, llamado: string) {
  return pausarEn(dueno, "empleo.llamado", "id", llamado);
}

/**
 * Pone la pausa en las opciones de un aviso: quien guarde el aviso se detiene
 * al escribir su primera opción, con la fila del aviso ya insertada y sin
 * confirmar. Devuelve cómo esperar a que llegue y cómo soltarlo.
 */
export function pausarAlGuardarLasOpciones(dueno: postgres.Sql, aviso: string) {
  return pausarEn(dueno, "empleo.aviso_opcion", "aviso_id", aviso, "insert");
}

/**
 * Detiene a quien anota un correo en la bandeja del equipo: la invitación ya pasó sus
 * revisiones y está escrita, sin confirmar (RF-TAL-52).
 */
export async function pausarAlAnotarElEnvio(dueno: postgres.Sql) {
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
    $f$;
    insert into public.pausa_de_prueba (nombre) values ('${nombre}');
    create trigger ${nombre} before insert on control.envio_de_correo for each row
      execute function public.pausa_de_prueba('${nombre}')`);
  return {
    llego: () => esperarLaPausa(dueno),
    soltar: async () => {
      await dueno.unsafe("delete from public.pausa_de_prueba where nombre = $1", [nombre]);
    },
  };
}

async function pausarEn(
  dueno: postgres.Sql,
  tabla: string,
  columna: string,
  valor: string,
  momento: "update" | "insert" = "update",
) {
  if (!/^[0-9a-f-]{36}$/.test(valor)) throw new Error(`Id inválido: ${valor}`);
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
    // Al cambiar se mira la fila de antes; al insertar no hay otra que la nueva.
    `create trigger ${nombre} before ${momento} on ${tabla} for each row
       when (${momento === "update" ? "old" : "new"}.${columna} = '${valor}'::uuid)
       execute function public.pausa_de_prueba('${nombre}')`,
  );
  return {
    llego: () => esperarLaPausa(dueno),
    soltar: async () => {
      await dueno.unsafe("delete from public.pausa_de_prueba where nombre = $1", [nombre]);
    },
  };
}

/**
 * Prepara la pausa de la cola del equipo. La cola no tiene seguridad por fila,
 * así que la prueba se la pone solo en su base: una política que detiene a la
 * conexión anotada en la primera fila de la cola que mira, cuando su sentencia
 * ya tomó la foto. No cambia la función que se prueba. Se prepara antes de
 * abrir cualquier escritura en la cola: crear la política pide la tabla entera.
 * Si la sentencia que se detiene no es la que se quiere probar, la escritura
 * queda antes de su foto: la prueba lo nota porque ve el valor nuevo.
 */
export async function prepararPausaEnLaCola(dueno: postgres.Sql) {
  const [cola] = await dueno<{ protegida: boolean }[]>`
    select relrowsecurity as protegida from pg_class
     where oid = 'control.revision_del_equipo'::regclass`;
  if (cola?.protegida) {
    // La política que deja pasar todo taparía las de verdad.
    throw new Error("La cola ya tiene seguridad por fila: revise esta pausa");
  }
  await dueno.unsafe(`
    create table if not exists public.pausa_de_prueba (nombre text primary key);
    create or replace function public.pausa_en_la_cola() returns boolean
      language plpgsql volatile security definer set search_path = '' as $f$
    begin
      while exists (select 1 from public.pausa_de_prueba p
                     where p.nombre = 'cola_' || pg_catalog.pg_backend_pid()) loop
        perform pg_catalog.pg_sleep(0.02);
      end loop;
      return true;
    end
    $f$;
    grant execute on function public.pausa_en_la_cola() to public;
    alter table control.revision_del_equipo enable row level security;
    create policy todo_como_antes on control.revision_del_equipo using (true) with check (true);
    create policy pausa_de_prueba on control.revision_del_equipo as restrictive for select
      using (public.pausa_en_la_cola());`);
}

/**
 * Detiene a la conexión pid en su próxima lectura de la cola. Devuelve cómo
 * esperar a que llegue y cómo soltarla. Antes, prepararPausaEnLaCola.
 */
export async function pausarAlLeerLaCola(dueno: postgres.Sql, pid: number) {
  const nombre = `cola_${pid}`;
  await dueno.unsafe("insert into public.pausa_de_prueba (nombre) values ($1)", [nombre]);
  return {
    llego: () => esperarLaPausa(dueno, pid),
    soltar: async () => {
      await dueno.unsafe("delete from public.pausa_de_prueba where nombre = $1", [nombre]);
    },
  };
}
